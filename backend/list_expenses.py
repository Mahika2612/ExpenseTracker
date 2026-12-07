import os
import boto3
from boto3.dynamodb.conditions import Key
from validation import build_response

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle GET /expenses to query, filter, and summarize user expenses."""
    params = event.get("queryStringParameters") or {}
    user_id = (params.get("userId") or "").strip()

    if not user_id:
        return build_response(400, {"error": "Query parameter 'userId' is required."})

    category_filter = (params.get("category") or "").strip()
    date_filter = (params.get("date") or "").strip()

    response = table.query(
        KeyConditionExpression=Key("PK").eq(f"USER#{user_id}")
        & Key("SK").begins_with("EXP#")
    )
    items = response.get("Items", [])

    if category_filter:
        items = [i for i in items if i.get("category") == category_filter]
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]

    items.sort(key=lambda x: (x.get("date", ""), x.get("createdAt", "")), reverse=True)
    total_amount = round(sum(float(i.get("amount", 0)) for i in items), 2)

    return build_response(
        200,
        {
            "userId": user_id,
            "count": len(items),
            "totalAmount": total_amount,
            "items": items,
        },
    )
