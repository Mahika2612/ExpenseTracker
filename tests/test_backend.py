import json
import sys
import types
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import MagicMock

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def _install_boto3_stubs():
    """Install lightweight boto3/botocore stubs when running offline without AWS SDK."""
    if "boto3" in sys.modules:
        return

    class _KeyExpr:
        def __init__(self, name):
            self.name = name

        def eq(self, value):
            return ("eq", self.name, value)

        def begins_with(self, value):
            return ("begins_with", self.name, value)

    class _AndExpr:
        def __init__(self, left, right):
            self.left = left
            self.right = right

    class _KeyCondition(_KeyExpr):
        def eq(self, value):
            return _KeyConditionResult(("eq", self.name, value))

        def begins_with(self, value):
            return _KeyConditionResult(("begins_with", self.name, value))

    class _KeyConditionResult:
        def __init__(self, expr):
            self.expr = expr

        def __and__(self, other):
            return _AndExpr(self.expr, other.expr)

    class _ClientError(Exception):
        def __init__(self, error_response, operation_name):
            super().__init__(error_response["Error"]["Code"])
            self.response = error_response
            self.operation_name = operation_name

    boto3_mod = types.ModuleType("boto3")
    boto3_mod.resource = MagicMock(return_value=MagicMock(Table=MagicMock(return_value=MagicMock())))

    dynamodb_mod = types.ModuleType("boto3.dynamodb")
    conditions_mod = types.ModuleType("boto3.dynamodb.conditions")
    conditions_mod.Key = _KeyCondition

    botocore_mod = types.ModuleType("botocore")
    exceptions_mod = types.ModuleType("botocore.exceptions")
    exceptions_mod.ClientError = _ClientError

    sys.modules["boto3"] = boto3_mod
    sys.modules["boto3.dynamodb"] = dynamodb_mod
    sys.modules["boto3.dynamodb.conditions"] = conditions_mod
    sys.modules["botocore"] = botocore_mod
    sys.modules["botocore.exceptions"] = exceptions_mod


_install_boto3_stubs()

import validation  # noqa: E402
import create_expense  # noqa: E402
import list_expenses  # noqa: E402
import update_expense  # noqa: E402
from botocore.exceptions import ClientError  # noqa: E402


class TestValidation(unittest.TestCase):
    def test_valid_payload_returns_no_errors(self):
        payload = {
            "userId": "u_101",
            "amount": 250,
            "category": "Food",
            "date": "2026-12-04",
            "note": "Lunch",
        }
        self.assertEqual(validation.validate_expense(payload), [])

    def test_negative_amount_fails_validation(self):
        payload = {
            "userId": "u_101",
            "amount": -50,
            "category": "Food",
            "date": "2026-12-04",
        }
        errors = validation.validate_expense(payload)
        self.assertIn("amount must be a number greater than 0.", errors)

    def test_boolean_amount_fails_validation(self):
        payload = {
            "userId": "u_101",
            "amount": True,
            "category": "Food",
            "date": "2026-12-04",
        }
        errors = validation.validate_expense(payload)
        self.assertIn("amount must be a number greater than 0.", errors)

    def test_invalid_category_and_date_fail(self):
        payload = {
            "userId": "u_101",
            "amount": 100,
            "category": "InvalidCat",
            "date": "04-12-2026",
        }
        errors = validation.validate_expense(payload)
        self.assertEqual(len(errors), 2)

    def test_decimal_encoder_serializes_decimal_to_float(self):
        res = validation.build_response(200, {"amount": Decimal("250.50")})
        self.assertEqual(res["statusCode"], 200)
        self.assertEqual(json.loads(res["body"]), {"amount": 250.5})


class TestLambdaHandlers(unittest.TestCase):
    def test_create_expense_success(self):
        mock_table = MagicMock()
        create_expense.table = mock_table

        event = {
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "amount": 250,
                    "category": "Food",
                    "date": "2026-12-04",
                    "note": "Lunch",
                }
            )
        }
        res = create_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 201)
        body = json.loads(res["body"])
        self.assertEqual(body["message"], "Expense created successfully")
        self.assertEqual(body["item"]["PK"], "USER#u_101")
        self.assertTrue(body["item"]["SK"].startswith("EXP#exp_"))
        mock_table.put_item.assert_called_once()

    def test_create_expense_invalid_amount_returns_400(self):
        mock_table = MagicMock()
        create_expense.table = mock_table

        event = {
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "amount": -50,
                    "category": "Food",
                    "date": "2026-12-04",
                }
            )
        }
        res = create_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 400)
        mock_table.put_item.assert_not_called()

    def test_list_expenses_filters_and_sums(self):
        mock_table = MagicMock()
        mock_table.query.return_value = {
            "Items": [
                {
                    "expenseId": "exp_1",
                    "userId": "u_101",
                    "amount": Decimal("250.00"),
                    "category": "Food",
                    "date": "2026-12-04",
                    "createdAt": "2026-12-04T12:00:00Z",
                },
                {
                    "expenseId": "exp_2",
                    "userId": "u_101",
                    "amount": Decimal("400.00"),
                    "category": "Travel",
                    "date": "2026-12-03",
                    "createdAt": "2026-12-03T10:00:00Z",
                },
            ]
        }
        list_expenses.table = mock_table

        res = list_expenses.lambda_handler(
            {"queryStringParameters": {"userId": "u_101"}}, None
        )
        self.assertEqual(res["statusCode"], 200)
        body = json.loads(res["body"])
        self.assertEqual(body["count"], 2)
        self.assertEqual(body["totalAmount"], 650.0)

        res_filtered = list_expenses.lambda_handler(
            {"queryStringParameters": {"userId": "u_101", "category": "Food"}}, None
        )
        body_filtered = json.loads(res_filtered["body"])
        self.assertEqual(body_filtered["count"], 1)
        self.assertEqual(body_filtered["totalAmount"], 250.0)

    def test_update_expense_success_and_not_found(self):
        mock_table = MagicMock()
        mock_table.update_item.return_value = {
            "Attributes": {
                "expenseId": "exp_1",
                "userId": "u_101",
                "amount": Decimal("300.00"),
                "category": "Food",
                "date": "2026-12-04",
                "note": "Team Lunch",
            }
        }
        update_expense.table = mock_table

        event = {
            "pathParameters": {"expenseId": "exp_1"},
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "amount": 300,
                    "category": "Food",
                    "date": "2026-12-04",
                    "note": "Team Lunch",
                }
            ),
        }
        res = update_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 200)

        mock_table.update_item.side_effect = ClientError(
            {"Error": {"Code": "ConditionalCheckFailedException"}}, "UpdateItem"
        )
        res_missing = update_expense.lambda_handler(event, None)
        self.assertEqual(res_missing["statusCode"], 404)


if __name__ == "__main__":
    unittest.main()
