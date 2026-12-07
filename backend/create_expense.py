import json
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal
import boto3
from validation import build_response, validate_expense

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle POST /expenses to validate and persist a new expense item."""
    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return build_response(400, {"error": "Invalid JSON request body."})

    errors = validate_expense(body)
    if errors:
        return build_response(400, {"error": "Validation failed", "details": errors})

    user_id = body["userId"].strip()
    expense_id = f"exp_{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    item = {
        "PK": f"USER#{user_id}",
        "SK": f"EXP#{expense_id}",
        "expenseId": expense_id,
        "userId": user_id,
        "amount": Decimal(str(round(float(body["amount"]), 2))),
        "category": body["category"],
        "date": body["date"],
        "note": (body.get("note") or "").strip(),
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }

    table.put_item(Item=item)
    return build_response(201, {"message": "Expense created successfully", "item": item})
