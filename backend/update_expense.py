import json
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal
import boto3
from botocore.exceptions import ClientError
from validation import build_response, validate_expense

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle PUT /expenses/{expenseId} to update an item or convert expense <-> income."""
    path_params = event.get("pathParameters") or {}
    expense_id = (path_params.get("expenseId") or "").strip()
    if not expense_id:
        return build_response(400, {"error": "Path parameter 'expenseId' is required."})

    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return build_response(400, {"error": "Invalid JSON request body."})

    if "type" not in body and expense_id.startswith("inc_"):
        body["type"] = "income"

    errors = validate_expense(body)
    if errors:
        return build_response(400, {"error": "Validation failed", "details": errors})

    user_id = body["userId"].strip()
    old_sk_prefix = "INC" if expense_id.startswith("inc_") else "EXP"
    tx_type = body.get("type", "income" if old_sk_prefix == "INC" else "expense")
    new_sk_prefix = "INC" if tx_type == "income" else "EXP"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    amount_dec = Decimal(str(round(float(body["amount"]), 2)))
    note_str = (body.get("note") or "").strip()

    # If type did not change, update in place
    if old_sk_prefix == new_sk_prefix:
        try:
            result = table.update_item(
                Key={"PK": f"USER#{user_id}", "SK": f"{old_sk_prefix}#{expense_id}"},
                UpdateExpression=(
                    "SET amount = :amt, category = :cat, #dt = :dt, "
                    "note = :nt, #tp = :tp, updatedAt = :upd"
                ),
                ConditionExpression="attribute_exists(PK) AND attribute_exists(SK)",
                ExpressionAttributeNames={"#dt": "date", "#tp": "type"},
                ExpressionAttributeValues={
                    ":amt": amount_dec,
                    ":cat": body["category"],
                    ":dt": body["date"],
                    ":nt": note_str,
                    ":tp": tx_type,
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

        label = "Income" if tx_type == "income" else "Expense"
        return build_response(
            200,
            {"message": f"{label} updated successfully", "item": result["Attributes"]},
        )

    # Type changed (expense <-> income): move to new SK prefix while preserving createdAt
    existing = table.get_item(
        Key={"PK": f"USER#{user_id}", "SK": f"{old_sk_prefix}#{expense_id}"}
    ).get("Item")
    if not existing:
        return build_response(
            404,
            {"error": "Expense not found for the specified userId and expenseId."},
        )

    new_prefix = "inc" if tx_type == "income" else "exp"
    new_id = f"{new_prefix}_{uuid.uuid4().hex[:8]}"
    new_item = {
        "PK": f"USER#{user_id}",
        "SK": f"{new_sk_prefix}#{new_id}",
        "expenseId": new_id,
        "userId": user_id,
        "type": tx_type,
        "amount": amount_dec,
        "category": body["category"],
        "date": body["date"],
        "note": note_str,
        "createdAt": existing.get("createdAt", now_iso),
        "updatedAt": now_iso,
    }
    table.put_item(Item=new_item)
    table.delete_item(Key={"PK": f"USER#{user_id}", "SK": f"{old_sk_prefix}#{expense_id}"})

    label = "Income" if tx_type == "income" else "Expense"
    return build_response(
        200,
        {"message": f"Converted to {label} successfully", "item": new_item},
    )
