import json
import math
import re
from datetime import datetime
from decimal import Decimal

ALLOWED_EXPENSE_CATEGORIES = {"Food", "Travel", "Bills", "Shopping", "Health", "Other"}
ALLOWED_INCOME_SOURCES = {"Salary", "Pocket Money", "Transfer", "Freelance", "Bonus", "Other"}
ALLOWED_CATEGORIES = ALLOWED_EXPENSE_CATEGORIES
ALLOWED_TYPES = {"expense", "income"}
MAX_NOTE_LENGTH = 200
MAX_USER_ID_LENGTH = 64
ISO_DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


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
            "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        },
        "body": json.dumps(body, cls=DecimalEncoder),
    }


def sanitize_note(note: str) -> str:
    """Trim surrounding whitespace and strip unsafe control characters from a note."""
    cleaned = "".join(ch for ch in note if ch == "\t" or ord(ch) >= 32)
    return cleaned.strip()


def validate_expense(payload: dict) -> list[str]:
    """Validate an expense or income payload and return a list of error messages."""
    if not isinstance(payload, dict):
        return ["Request body must be a JSON object."]

    errors = []

    tx_type = payload.get("type", "expense")
    if not isinstance(tx_type, str) or tx_type not in ALLOWED_TYPES:
        errors.append("type must be either 'expense' or 'income'.")
        tx_type = "expense"

    user_id = payload.get("userId")
    if not isinstance(user_id, str) or not user_id.strip():
        errors.append("userId is required and must be a non-empty string.")
    elif len(user_id.strip()) > MAX_USER_ID_LENGTH:
        errors.append(f"userId must be at most {MAX_USER_ID_LENGTH} characters.")

    amount = payload.get("amount")
    if amount is None or isinstance(amount, bool):
        errors.append("amount must be a number greater than 0.")
    else:
        try:
            numeric_amount = float(amount)
            if not math.isfinite(numeric_amount):
                errors.append("amount must be a finite number greater than 0.")
            elif numeric_amount <= 0:
                errors.append("amount must be a number greater than 0.")
        except (TypeError, ValueError):
            errors.append("amount must be a valid number.")

    category = payload.get("category")
    allowed = ALLOWED_INCOME_SOURCES if tx_type == "income" else ALLOWED_EXPENSE_CATEGORIES
    if not isinstance(category, str) or category not in allowed:
        label = "source" if tx_type == "income" else "category"
        errors.append(f"{label} must be one of: {', '.join(sorted(allowed))}.")

    date_str = payload.get("date", "")
    if not isinstance(date_str, str) or not ISO_DATE_PATTERN.match(date_str):
        errors.append("date must follow YYYY-MM-DD format.")
    else:
        try:
            datetime.strptime(date_str, "%Y-%m-%d")
        except ValueError:
            errors.append("date must follow YYYY-MM-DD format.")

    note = payload.get("note", "")
    if note is not None:
        if not isinstance(note, str):
            errors.append("note must be a string.")
        elif "\x00" in note:
            errors.append("note contains invalid null characters.")
        elif len(sanitize_note(note)) > MAX_NOTE_LENGTH:
            errors.append(f"note must be at most {MAX_NOTE_LENGTH} characters.")

    return errors
