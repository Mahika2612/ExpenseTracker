import json
from datetime import datetime
from decimal import Decimal

ALLOWED_CATEGORIES = {"Food", "Travel", "Bills", "Shopping", "Health", "Other"}


class DecimalEncoder(json.JSONEncoder):
    """JSON encoder that converts DynamoDB Decimal values to float."""

    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def build_response(status_code: int, body: dict) -> dict:
    """Build a standardized API Gateway HTTP response with CORS headers."""
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        },
        "body": json.dumps(body, cls=DecimalEncoder),
    }


def validate_expense(payload: dict) -> list[str]:
    """Validate an expense payload and return a list of error messages."""
    if not isinstance(payload, dict):
        return ["Request body must be a JSON object."]

    errors = []

    user_id = payload.get("userId")
    if not user_id or not isinstance(user_id, str) or not user_id.strip():
        errors.append("userId is required and must be a non-empty string.")

    amount = payload.get("amount")
    try:
        if amount is None or isinstance(amount, bool) or float(amount) <= 0:
            errors.append("amount must be a number greater than 0.")
    except (TypeError, ValueError):
        errors.append("amount must be a valid number.")

    category = payload.get("category")
    if category not in ALLOWED_CATEGORIES:
        errors.append(
            f"category must be one of: {', '.join(sorted(ALLOWED_CATEGORIES))}."
        )

    date_str = payload.get("date", "")
    if not isinstance(date_str, str):
        errors.append("date must be a string in YYYY-MM-DD format.")
    else:
        try:
            datetime.strptime(date_str, "%Y-%m-%d")
        except ValueError:
            errors.append("date must follow YYYY-MM-DD format.")

    note = payload.get("note", "")
    if note is not None and not isinstance(note, str):
        errors.append("note must be a string.")

    return errors
