import os
import boto3
from boto3.dynamodb.conditions import Key
from validation import build_response

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
    """Handle GET /expenses to query, filter, and summarize user expenses & income."""
    params = event.get("queryStringParameters") or {}
    user_id = (params.get("userId") or "").strip()

    if not user_id:
        return build_response(400, {"error": "Query parameter 'userId' is required."})

    type_filter = (params.get("type") or "").strip()
    category_filter = (params.get("category") or "").strip()
    date_filter = (params.get("date") or "").strip()

    response = table.query(
        KeyConditionExpression=Key("PK").eq(f"USER#{user_id}")
    )
    raw_items = response.get("Items", [])

    # Exclude user profile record (SK = PROFILE) and normalize legacy items without type
    all_transactions = []
    for item in raw_items:
        sk = item.get("SK", "")
        if sk == "PROFILE":
            continue
        if "type" not in item:
            item["type"] = "income" if sk.startswith("INC#") else "expense"
        all_transactions.append(item)

    total_income = round(
        sum(float(i.get("amount", 0)) for i in all_transactions if i.get("type") == "income"),
        2,
    )
    total_expense = round(
        sum(float(i.get("amount", 0)) for i in all_transactions if i.get("type") != "income"),
        2,
    )
    net_income = round(total_income - total_expense, 2)

    items = list(all_transactions)
    if type_filter in ("expense", "income"):
        items = [i for i in items if i.get("type") == type_filter]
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
            "totalIncome": total_income,
            "totalExpense": total_expense,
            "netIncome": net_income,
            "items": items,
        },
    )
