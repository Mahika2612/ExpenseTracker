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

    class _KeyConditionResult:
        def __init__(self, expr):
            self.expr = expr

        def __and__(self, other):
            return ("and", self.expr, other.expr)

    class _KeyCondition:
        def __init__(self, name):
            self.name = name

        def eq(self, value):
            return _KeyConditionResult(("eq", self.name, value))

        def begins_with(self, value):
            return _KeyConditionResult(("begins_with", self.name, value))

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
import delete_expense  # noqa: E402
import auth  # noqa: E402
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

    def test_valid_income_payload_returns_no_errors(self):
        payload = {
            "userId": "u_101",
            "type": "income",
            "amount": 5000,
            "category": "Pocket Money",
            "date": "2026-12-04",
            "note": "Monthly allowance",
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

    def test_nan_and_infinity_amounts_fail_validation(self):
        for bad_amount in (float("nan"), float("inf"), float("-inf"), "NaN", "Infinity", "-Infinity"):
            payload = {
                "userId": "u_101",
                "amount": bad_amount,
                "category": "Food",
                "date": "2026-12-04",
            }
            errors = validation.validate_expense(payload)
            self.assertIn("amount must be a finite number greater than 0.", errors)

    def test_invalid_type_values_fail_validation(self):
        for bad_type in ("transfer", None, 123, ["expense"]):
            payload = {
                "userId": "u_101",
                "type": bad_type,
                "amount": 100,
                "category": "Food",
                "date": "2026-12-04",
            }
            errors = validation.validate_expense(payload)
            self.assertIn("type must be either 'expense' or 'income'.", errors)

    def test_note_max_length_and_sanitization(self):
        too_long = {
            "userId": "u_101",
            "amount": 100,
            "category": "Food",
            "date": "2026-12-04",
            "note": "a" * 201,
        }
        errors_long = validation.validate_expense(too_long)
        self.assertIn("note must be at most 200 characters.", errors_long)

        null_byte = {
            "userId": "u_101",
            "amount": 100,
            "category": "Food",
            "date": "2026-12-04",
            "note": "Lunch\x00test",
        }
        self.assertIn("note contains invalid null characters.", validation.validate_expense(null_byte))

        exact_boundary = {
            "userId": "u_101",
            "amount": 100,
            "category": "Food",
            "date": "2026-12-04",
            "note": f"   {'a' * 200}   ",
        }
        self.assertEqual(validation.validate_expense(exact_boundary), [])
        self.assertEqual(validation.sanitize_note("  Coffee\x07 break  "), "Coffee break")

    def test_non_padded_and_invalid_dates_fail(self):
        for bad_date in ("2026-1-4", "2026-02-30", 20261204):
            payload = {
                "userId": "u_101",
                "amount": 100,
                "category": "Food",
                "date": bad_date,
            }
            errors = validation.validate_expense(payload)
            self.assertIn("date must follow YYYY-MM-DD format.", errors)

    def test_non_dict_payload_and_unhashable_category_fail(self):
        self.assertEqual(
            validation.validate_expense(["not", "a", "dict"]),
            ["Request body must be a JSON object."],
        )
        errors = validation.validate_expense(
            {
                "userId": "u_101",
                "amount": 100,
                "category": ["Food"],
                "date": "2026-12-04",
            }
        )
        self.assertTrue(any("category must be one of:" in err for err in errors))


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

    def test_create_income_success(self):
        mock_table = MagicMock()
        create_expense.table = mock_table

        event = {
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "type": "income",
                    "amount": 1500,
                    "category": "Salary",
                    "date": "2026-12-04",
                    "note": "Stipend",
                }
            )
        }
        res = create_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 201)
        body = json.loads(res["body"])
        self.assertEqual(body["message"], "Income created successfully")
        self.assertEqual(body["item"]["type"], "income")
        self.assertTrue(body["item"]["SK"].startswith("INC#inc_"))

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

    def test_list_expenses_filters_and_computes_net_income(self):
        mock_table = MagicMock()
        mock_table.query.return_value = {
            "Items": [
                {
                    "PK": "USER#u_101",
                    "SK": "PROFILE",
                    "userId": "u_101",
                    "name": "Mahika",
                },
                {
                    "SK": "EXP#exp_1",
                    "expenseId": "exp_1",
                    "userId": "u_101",
                    "type": "expense",
                    "amount": Decimal("250.00"),
                    "category": "Food",
                    "date": "2026-12-04",
                    "createdAt": "2026-12-04T12:00:00Z",
                },
                {
                    "SK": "INC#inc_1",
                    "expenseId": "inc_1",
                    "userId": "u_101",
                    "type": "income",
                    "amount": Decimal("1000.00"),
                    "category": "Pocket Money",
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
        self.assertEqual(body["totalIncome"], 1000.0)
        self.assertEqual(body["totalExpense"], 250.0)
        self.assertEqual(body["netIncome"], 750.0)

        res_income = list_expenses.lambda_handler(
            {"queryStringParameters": {"userId": "u_101", "type": "income"}}, None
        )
        body_income = json.loads(res_income["body"])
        self.assertEqual(body_income["count"], 1)
        self.assertEqual(body_income["totalAmount"], 1000.0)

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

    def test_create_expense_nan_amount_returns_400(self):
        mock_table = MagicMock()
        create_expense.table = mock_table

        event = {
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "amount": "NaN",
                    "category": "Food",
                    "date": "2026-12-04",
                }
            )
        }
        res = create_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 400)
        body = json.loads(res["body"])
        self.assertIn("amount must be a finite number greater than 0.", body["details"])
        mock_table.put_item.assert_not_called()

    def test_malformed_json_bodies_return_400(self):
        mock_table = MagicMock()
        create_expense.table = mock_table
        update_expense.table = mock_table

        res_create = create_expense.lambda_handler({"body": "{bad-json"}, None)
        self.assertEqual(res_create["statusCode"], 400)
        self.assertEqual(json.loads(res_create["body"])["error"], "Invalid JSON request body.")

        res_update = update_expense.lambda_handler(
            {"pathParameters": {"expenseId": "exp_1"}, "body": "{bad-json"}, None
        )
        self.assertEqual(res_update["statusCode"], 400)
        self.assertEqual(json.loads(res_update["body"])["error"], "Invalid JSON request body.")

    def test_list_expenses_missing_user_id_returns_400(self):
        mock_table = MagicMock()
        list_expenses.table = mock_table

        for qs in ({}, None, {"userId": "   "}):
            res = list_expenses.lambda_handler({"queryStringParameters": qs}, None)
            self.assertEqual(res["statusCode"], 400)
            self.assertEqual(
                json.loads(res["body"])["error"],
                "Query parameter 'userId' is required.",
            )
        mock_table.query.assert_not_called()

    def test_update_expense_converts_expense_to_income(self):
        mock_table = MagicMock()
        mock_table.get_item.return_value = {
            "Item": {
                "PK": "USER#u_101",
                "SK": "EXP#exp_1",
                "createdAt": "2026-12-04T10:00:00Z",
            }
        }
        update_expense.table = mock_table

        event = {
            "pathParameters": {"expenseId": "exp_1"},
            "body": json.dumps(
                {
                    "userId": "u_101",
                    "type": "income",
                    "amount": 500,
                    "category": "Pocket Money",
                    "date": "2026-12-04",
                    "note": "Fixed type",
                }
            ),
        }
        res = update_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 200)
        body = json.loads(res["body"])
        self.assertEqual(body["item"]["type"], "income")
        self.assertTrue(body["item"]["SK"].startswith("INC#inc_"))
        self.assertEqual(body["item"]["createdAt"], "2026-12-04T10:00:00Z")
        mock_table.put_item.assert_called_once()
        mock_table.delete_item.assert_called_once()

    def test_delete_expense_success_and_not_found(self):
        mock_table = MagicMock()
        delete_expense.table = mock_table

        event = {
            "pathParameters": {"expenseId": "exp_1"},
            "queryStringParameters": {"userId": "u_101"},
        }
        res = delete_expense.lambda_handler(event, None)
        self.assertEqual(res["statusCode"], 200)
        mock_table.delete_item.assert_called_once()

        mock_table.delete_item.side_effect = ClientError(
            {"Error": {"Code": "ConditionalCheckFailedException"}}, "DeleteItem"
        )
        res_missing = delete_expense.lambda_handler(event, None)
        self.assertEqual(res_missing["statusCode"], 404)


class TestAuthHandler(unittest.TestCase):
    def test_register_and_login_flow(self):
        mock_table = MagicMock()
        auth.table = mock_table

        reg_event = {
            "rawPath": "/auth/register",
            "body": json.dumps(
                {"userId": "mahika", "name": "Mahika Das", "password": "secret123"}
            ),
        }
        res_reg = auth.lambda_handler(reg_event, None)
        self.assertEqual(res_reg["statusCode"], 201)
        stored_item = mock_table.put_item.call_args.kwargs["Item"]
        self.assertEqual(stored_item["PK"], "USER#mahika")
        self.assertEqual(stored_item["SK"], "PROFILE")

        mock_table.get_item.return_value = {"Item": stored_item}
        login_ok = auth.lambda_handler(
            {
                "rawPath": "/auth/login",
                "body": json.dumps({"userId": "mahika", "password": "secret123"}),
            },
            None,
        )
        self.assertEqual(login_ok["statusCode"], 200)

        login_bad = auth.lambda_handler(
            {
                "rawPath": "/auth/login",
                "body": json.dumps({"userId": "mahika", "password": "wrong"}),
            },
            None,
        )
        self.assertEqual(login_bad["statusCode"], 401)

    def test_duplicate_user_registration_returns_409(self):
        mock_table = MagicMock()
        mock_table.put_item.side_effect = ClientError(
            {"Error": {"Code": "ConditionalCheckFailedException"}}, "PutItem"
        )
        auth.table = mock_table

        res = auth.lambda_handler(
            {
                "rawPath": "/auth/register",
                "body": json.dumps(
                    {"userId": "mahika", "name": "Mahika Das", "password": "secret123"}
                ),
            },
            None,
        )
        self.assertEqual(res["statusCode"], 409)
        self.assertEqual(
            json.loads(res["body"])["error"],
            "An account with this User ID already exists.",
        )

    def test_auth_malformed_json_returns_400(self):
        res = auth.lambda_handler({"rawPath": "/auth/login", "body": "{bad-json"}, None)
        self.assertEqual(res["statusCode"], 400)
        self.assertEqual(json.loads(res["body"])["error"], "Invalid JSON request body.")


if __name__ == "__main__":
    unittest.main()
