import os
import boto3
from botocore.exceptions import ClientError
from validation import build_response

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle DELETE /expenses/{expenseId}?userId=... to remove an expense or income item."""
    path_params = event.get("pathParameters") or {}
    expense_id = (path_params.get("expenseId") or "").strip()
    if not expense_id:
        return build_response(400, {"error": "Path parameter 'expenseId' is required."})

    params = event.get("queryStringParameters") or {}
    user_id = (params.get("userId") or "").strip()
    if not user_id:
        return build_response(400, {"error": "Query parameter 'userId' is required."})

    sk_prefix = "INC" if expense_id.startswith("inc_") else "EXP"

    try:
        table.delete_item(
            Key={"PK": f"USER#{user_id}", "SK": f"{sk_prefix}#{expense_id}"},
            ConditionExpression="attribute_exists(PK) AND attribute_exists(SK)",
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
        {"message": "Transaction deleted successfully", "expenseId": expense_id},
    )
