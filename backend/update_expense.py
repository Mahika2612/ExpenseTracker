import json
import os
from datetime import datetime, timezone
from decimal import Decimal
import boto3
from botocore.exceptions import ClientError
from validation import build_response, validate_expense

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle PUT /expenses/{expenseId} to update an existing expense item."""
    path_params = event.get("pathParameters") or {}
    expense_id = (path_params.get("expenseId") or "").strip()
    if not expense_id:
        return build_response(400, {"error": "Path parameter 'expenseId' is required."})

    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return build_response(400, {"error": "Invalid JSON request body."})

    errors = validate_expense(body)
    if errors:
        return build_response(400, {"error": "Validation failed", "details": errors})

    user_id = body["userId"].strip()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    try:
        result = table.update_item(
            Key={"PK": f"USER#{user_id}", "SK": f"EXP#{expense_id}"},
            UpdateExpression=(
                "SET amount = :amt, category = :cat, #dt = :dt, "
                "note = :nt, updatedAt = :upd"
            ),
            ConditionExpression="attribute_exists(PK) AND attribute_exists(SK)",
            ExpressionAttributeNames={"#dt": "date"},
            ExpressionAttributeValues={
                ":amt": Decimal(str(round(float(body["amount"]), 2))),
                ":cat": body["category"],
                ":dt": body["date"],
                ":nt": (body.get("note") or "").strip(),
                ":upd": now_iso,
            },
            ReturnValues="ALL_NEW",
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return build_response(
                404,
                {"error": "Expense not found for the specified userId and expenseId."},
            )
        raise

    return build_response(
        200,
        {"message": "Expense updated successfully", "item": result["Attributes"]},
    )
