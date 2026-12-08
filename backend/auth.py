import hashlib
import hmac
import json
import os
import re
from datetime import datetime, timezone
import boto3
from botocore.exceptions import ClientError
from validation import build_response

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))

USER_ID_PATTERN = re.compile(r"^[a-zA-Z0-9_-]{3,30}$")


def _hash_password(password: str, salt_hex: str | None = None) -> tuple[str, str]:
    """Hash a password with PBKDF2-HMAC-SHA256 and return (salt_hex, hash_hex)."""
    salt = bytes.fromhex(salt_hex) if salt_hex else os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
    return salt.hex(), digest.hex()


def _handle_register(body: dict) -> dict:
    user_id = (body.get("userId") or "").strip().lower()
    name = (body.get("name") or "").strip()
    password = body.get("password") or ""

    errors = []
    if not USER_ID_PATTERN.match(user_id):
        errors.append("userId must be 3-30 characters (letters, numbers, _ or -).")
    if not name:
        errors.append("name is required.")
    if not isinstance(password, str) or len(password) < 4:
        errors.append("password must be at least 4 characters.")

    if errors:
        return build_response(400, {"error": "Validation failed", "details": errors})

    salt_hex, hash_hex = _hash_password(password)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    try:
        table.put_item(
            Item={
                "PK": f"USER#{user_id}",
                "SK": "PROFILE",
                "userId": user_id,
                "name": name,
                "passwordSalt": salt_hex,
                "passwordHash": hash_hex,
                "createdAt": now_iso,
            },
            ConditionExpression="attribute_not_exists(PK)",
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return build_response(409, {"error": "An account with this User ID already exists."})
        raise

    return build_response(
        201,
        {
            "message": "Account created successfully",
            "user": {"userId": user_id, "name": name},
        },
    )


def _handle_login(body: dict) -> dict:
    user_id = (body.get("userId") or "").strip().lower()
    password = body.get("password") or ""

    if not user_id or not isinstance(password, str) or not password:
        return build_response(400, {"error": "userId and password are required."})

    response = table.get_item(Key={"PK": f"USER#{user_id}", "SK": "PROFILE"})
    item = response.get("Item")
    if not item:
        return build_response(401, {"error": "Invalid User ID or password."})

    _, computed_hash = _hash_password(password, item["passwordSalt"])
    if not hmac.compare_digest(computed_hash, item["passwordHash"]):
        return build_response(401, {"error": "Invalid User ID or password."})

    return build_response(
        200,
        {
            "message": "Login successful",
            "user": {"userId": item["userId"], "name": item.get("name", item["userId"])},
        },
    )


def lambda_handler(event, context):
    """Handle POST /auth/register and POST /auth/login."""
    try:
        body = json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return build_response(400, {"error": "Invalid JSON request body."})

    path = (
        event.get("rawPath")
        or event.get("requestContext", {}).get("http", {}).get("path", "")
        or event.get("path", "")
    ).lower()

    if path.endswith("/register"):
        return _handle_register(body)
    if path.endswith("/login"):
        return _handle_login(body)

    return build_response(404, {"error": "Auth route not found."})
