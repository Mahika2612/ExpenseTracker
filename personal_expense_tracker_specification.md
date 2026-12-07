# Personal Expense Tracker (Serverless — AWS DynamoDB & Lambda)
## Complete Project & Technical Specification

The **Personal Expense Tracker** is a cloud-native, serverless web application built on Amazon Web Services (AWS) that enables users to record, retrieve, filter, summarize, and update personal financial expenses through a lightweight web interface and RESTful HTTP APIs.

The system eliminates traditional server management by orchestrating serverless compute (**AWS Lambda**), managed API routing (**Amazon API Gateway HTTP API**), and a NoSQL key-value/document store (**Amazon DynamoDB**), paired with a responsive single-page frontend built in **HTML5, CSS3, and vanilla JavaScript** (without heavy frontend frameworks or CSS libraries like Bootstrap).

The project is structured as a 4-member academic internship/capstone project with clean modular ownership across AWS infrastructure, Python backend validation, single-page UI & manual testing, and software engineering documentation (SRS, COCOMO, ERD, DFD, 14-section PPT, and Spiral-Bound Report).

---

# 1. PROJECT OBJECTIVES

The primary objective is to replace manual expense tracking (notebooks, scattered notes, or static spreadsheets) with a fast, zero-maintenance, serverless cloud expense manager.

The system allows users to:

- Add new expense entries with amount, category, date, and optional descriptive note.
- View all saved expenses sorted chronologically.
- Filter saved expenses by category or date.
- View real-time summary metrics (total expenditure, entry count, category-wise breakdown).
- Edit and update existing expense entries while preserving creation timestamps.
- Validate inputs strictly on both client and server sides before database persistence.
- Optionally visualize expense trends in **Amazon QuickSight** once core CRUD, testing, and documentation are finalized.

The project demonstrates practical mastery of:

- Serverless cloud architecture (AWS Lambda, API Gateway HTTP API, DynamoDB)
- Infrastructure permissions using AWS IAM (least-privilege execution roles)
- Python 3.12 backend development with `boto3` SDK
- NoSQL Partition Key (`PK`) and Sort Key (`SK`) modeling
- RESTful CRUD operations (`POST`, `GET`, `PUT`) and CORS configuration
- Client-server JSON contract enforcement
- Software engineering artifacts (SRS, Basic COCOMO estimation, ERD, DFD Levels 0–2)
- Collaborative Git & GitHub branch-based workflows

---

# 2. TEAM ROLES & MODULE OWNERSHIP

The project is divided into four isolated, parallel modules integrated through a frozen JSON API contract (`infra/api-contract.json`):

### 2.1 Mahika Das — Team Lead & Cloud Infrastructure Architect

Owns:
- Provisioning the Amazon DynamoDB table (`Expenses`) with On-Demand capacity.
- Creating the least-privilege IAM Role (`ExpenseTrackerLambdaRole`) for Lambda execution and DynamoDB access.
- Implementing and wiring the three Python AWS Lambda handlers (`create_expense.py`, `list_expenses.py`, `update_expense.py`) using `boto3`.
- Configuring Amazon API Gateway (HTTP API) routes (`POST /expenses`, `GET /expenses`, `PUT /expenses/{expenseId}`) and CORS headers.
- Maintaining the frozen JSON contract, publishing the live API Base URL, managing the GitHub repository, reviewing pull requests, and leading final integration.

### 2.2 Riya Halder — Backend Validation & Response Engineering

Owns:
- Designing and coding `backend/validation.py` in Python.
- Implementing strict server-side input checks (`userId` presence, `amount > 0`, valid category whitelist, ISO `YYYY-MM-DD` date format, note sanitization).
- Building standardized JSON response helpers and custom `Decimal` encoders so DynamoDB numeric types serialize cleanly to HTTP responses.

### 2.3 Piyush Gupta — Frontend UI & Quality Assurance Testing

Owns:
- Developing the single-page web interface (`frontend/index.html`) using semantic HTML5, custom CSS3, and JavaScript `fetch()`.
- Building the Add Expense form, Expense List table, Category/Date filter bar, Summary KPI cards, and inline/modal Edit Expense workflow.
- Executing manual test cases (including positive and negative test scenarios) against the live API and capturing sequential application + AWS DynamoDB screenshots.

### 2.4 Karishma Panjiyara — Documentation & System Modeling

Owns:
- Drafting the Software Requirements Specification (SRS), Basic COCOMO model calculation (targeting 4.5–5.5 months development time, excluding cost estimation), Entity-Relationship Diagram (ERD), Data Flow Diagrams (DFD Levels 0, 1, and 2), optional UML Use-Case diagram, Future Scope, Conclusion, and Bibliography.
- Compiling the 14-section project presentation (strictly max 2 project screenshots per slide) and preparing the Spiral-Bound Project Report formatted per the senior reference file kept in **Lab 10, 3rd Floor, Phase 3 Building**.

---

# 3. SYSTEM ARCHITECTURE

```text
+-----------------------------------------------------------------------+
|                         CLIENT TIER (BROWSER)                         |
|   Single-Page Application (frontend/index.html - HTML5 / CSS3 / JS)   |
+-----------------------------------+-----------------------------------+
                                    |
                          HTTPS / JSON + CORS
                                    |
                                    v
+-----------------------------------------------------------------------+
|                       API ROUTING TIER (AWS)                          |
|                    Amazon API Gateway (HTTP API)                      |
|   POST /expenses    |    GET /expenses    |    PUT /expenses/{id}     |
+----------+------------------------+------------------------+----------+
           |                        |                        |
           v                        v                        v
+--------------------+   +--------------------+   +--------------------+
|     AWS Lambda     |   |     AWS Lambda     |   |     AWS Lambda     |
| create_expense.py  |   |  list_expenses.py  |   | update_expense.py  |
+----------+---------+   +----------+---------+   +----------+---------+
           |                        |                        |
           +------------------------+------------------------+
                                    |
                    Shared Module: backend/validation.py
                    AWS SDK: boto3 (IAM Role Scoped)
                                    |
                                    v
+-----------------------------------------------------------------------+
|                        DATA PERSISTENCE TIER                          |
|                  Amazon DynamoDB (Table: Expenses)                    |
|              PK: USER#<userId>   |   SK: EXP#<expenseId>              |
+-----------------------------------+-----------------------------------+
                                    |
                      (Optional Analytics Extension)
                                    v
+-----------------------------------------------------------------------+
|                    Amazon QuickSight (BI Dashboard)                   |
+-----------------------------------------------------------------------+
```

### Request-Response Lifecycle

1. The user interacts with `index.html` in a web browser (adding, viewing, filtering, or editing an expense).
2. JavaScript `fetch()` sends an asynchronous HTTPS request with JSON payload or query parameters to the Amazon API Gateway HTTP API endpoint.
3. API Gateway evaluates CORS rules and invokes the mapped AWS Lambda Python function.
4. Lambda validates the request via `validation.py`, executes the scoped `boto3` operation (`put_item`, `query`, or `update_item`) against DynamoDB, and returns a structured JSON response with an appropriate HTTP status code (`200`, `201`, `400`, `404`, or `500`).
5. The frontend parses the JSON response, updates the DOM dynamically without a full page reload, and displays feedback alerts.

---

# 4. TECHNOLOGY STACK

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+) | Single-page UI, client-side validation, `fetch()` API calls, DOM rendering |
| **API Gateway** | Amazon API Gateway (HTTP API) | Public HTTPS endpoints, route mapping, CORS preflight handling |
| **Compute** | AWS Lambda (Python 3.12) | Stateless serverless business logic for Create, Read, and Update |
| **AWS SDK** | `boto3` | Python interface for DynamoDB operations |
| **Database** | Amazon DynamoDB (NoSQL) | Serverless key-value/document storage with On-Demand billing |
| **Security & Monitoring** | AWS IAM & Amazon CloudWatch | Least-privilege execution policies and Lambda execution logs |
| **Optional BI** | Amazon QuickSight | Visual spend analytics (optional post-MVP step) |
| **Version Control** | Git & GitHub | Branch-based team collaboration and code integration |

---

# 5. DATABASE DESIGN (AMAZON DYNAMODB)

## 5.1 Why Amazon DynamoDB (NoSQL)

- **Zero Server Administration:** Eliminates database server provisioning, patching, and connection pooling.
- **Single-Digit Millisecond Latency:** Key-based lookups (`PK` + `SK`) retrieve a user's expense ledger rapidly.
- **On-Demand Scaling:** Automatically scales read/write throughput to zero when idle and scales up seamlessly during testing and demos.
- **Flexible Schema:** Supports optional fields (such as `note`) without rigid table migrations.

## 5.2 Table Configuration

- **Table Name:** `Expenses`
- **Region:** `ap-south-1` (Mumbai)
- **Partition Key (PK):** `PK` (String)
- **Sort Key (SK):** `SK` (String)
- **Billing Mode:** On-Demand (Pay-per-request)

## 5.3 Primary Key Design & Update Optimization

- **Partition Key (`PK`):** `USER#<userId>` (e.g., `USER#u_101`) — isolates and groups all expenses belonging to a single user within one logical partition.
- **Sort Key (`SK`):** `EXP#<expenseId>` (e.g., `EXP#exp_8f92a1b4`) — uniquely identifies each expense under that user.

> **Architectural Rationale:** Keeping `date` as a standard item attribute rather than embedding it inside the `SK` allows `PUT /expenses/{expenseId}` to locate and update any item directly using `(PK = USER#<userId>, SK = EXP#<expenseId>)`—even when the user modifies the expense's date—without requiring a delete-and-reinsert operation. Chronological sorting by `date` descending is performed cleanly in Lambda before returning the response.

## 5.4 Frozen Item Schema (Attribute Dictionary)

Every record stored in the `Expenses` table adheres strictly to the following attribute contract:

| Attribute | DynamoDB Type | Example Value | Required | Description |
|---|---|---|---|---|
| `PK` | String (`S`) | `"USER#u_101"` | Yes | Partition key grouping records by user |
| `SK` | String (`S`) | `"EXP#exp_8f92a1b4"` | Yes | Sort key uniquely identifying the expense |
| `expenseId` | String (`S`) | `"exp_8f92a1b4"` | Yes | System-generated unique expense identifier |
| `userId` | String (`S`) | `"u_101"` | Yes | Identifier of the user owning the expense |
| `amount` | Number (`N` / `Decimal`) | `250.00` | Yes | Positive monetary value (`amount > 0`) |
| `category` | String (`S`) | `"Food"` | Yes | Allowed values: `Food`, `Travel`, `Bills`, `Shopping`, `Health`, `Other` |
| `date` | String (`S`) | `"2026-12-04"` | Yes | Expense date in ISO `YYYY-MM-DD` format |
| `note` | String (`S`) | `"Team Lunch"` | No | Optional short description (defaults to `""`) |
| `createdAt` | String (`S`) | `"2026-12-04T12:40:00Z"` | Yes | UTC ISO-8601 creation timestamp |
| `updatedAt` | String (`S`) | `"2026-12-04T12:45:00Z"` | Yes | UTC ISO-8601 last-modified timestamp |

### Sample Stored DynamoDB JSON Item

```json
{
  "PK": "USER#u_101",
  "SK": "EXP#exp_8f92a1b4",
  "expenseId": "exp_8f92a1b4",
  "userId": "u_101",
  "amount": 250.0,
  "category": "Food",
  "date": "2026-12-04",
  "note": "Lunch at campus cafeteria",
  "createdAt": "2026-12-04T12:40:00Z",
  "updatedAt": "2026-12-04T12:40:00Z"
}
```

---

# 6. FROZEN REST API SPECIFICATION (`infra/api-contract.json`)

All API endpoints accept and return `application/json` with CORS enabled (`Access-Control-Allow-Origin: *`).

## 6.1 Endpoint Summary

| Method | Route | Lambda Handler | DynamoDB Operation | Success Code |
|---|---|---|---|---|
| `POST` | `/expenses` | `create_expense.lambda_handler` | `put_item` | `201 Created` |
| `GET` | `/expenses` | `list_expenses.lambda_handler` | `query` | `200 OK` |
| `PUT` | `/expenses/{expenseId}` | `update_expense.lambda_handler` | `update_item` | `200 OK` |

---

## 6.2 `POST /expenses` — Create New Expense

**Request Payload:**
```json
{
  "userId": "u_101",
  "amount": 250,
  "category": "Food",
  "date": "2026-12-04",
  "note": "Lunch"
}
```

**Success Response (`201 Created`):**
```json
{
  "message": "Expense created successfully",
  "item": {
    "PK": "USER#u_101",
    "SK": "EXP#exp_8f92a1b4",
    "expenseId": "exp_8f92a1b4",
    "userId": "u_101",
    "amount": 250.0,
    "category": "Food",
    "date": "2026-12-04",
    "note": "Lunch",
    "createdAt": "2026-12-04T12:40:00Z",
    "updatedAt": "2026-12-04T12:40:00Z"
  }
}
```

**Validation Error Response (`400 Bad Request`):**
```json
{
  "error": "Validation failed",
  "details": [
    "amount must be a number greater than 0."
  ]
}
```

---

## 6.3 `GET /expenses` — List & Filter Expenses

**Query Parameters:**
- `userId` (Required): e.g., `?userId=u_101`
- `category` (Optional): e.g., `&category=Food`
- `date` (Optional): e.g., `&date=2026-12-04`

**Success Response (`200 OK`):**
```json
{
  "userId": "u_101",
  "count": 2,
  "totalAmount": 650.0,
  "items": [
    {
      "PK": "USER#u_101",
      "SK": "EXP#exp_8f92a1b4",
      "expenseId": "exp_8f92a1b4",
      "userId": "u_101",
      "amount": 250.0,
      "category": "Food",
      "date": "2026-12-04",
      "note": "Lunch",
      "createdAt": "2026-12-04T12:40:00Z",
      "updatedAt": "2026-12-04T12:40:00Z"
    }
  ]
}
```

---

## 6.4 `PUT /expenses/{expenseId}` — Update Existing Expense

**Path Parameter:** `expenseId` (e.g., `/expenses/exp_8f92a1b4`)

**Request Payload:**
```json
{
  "userId": "u_101",
  "amount": 300,
  "category": "Food",
  "date": "2026-12-04",
  "note": "Team Lunch (Updated)"
}
```

**Success Response (`200 OK`):**
```json
{
  "message": "Expense updated successfully",
  "item": {
    "PK": "USER#u_101",
    "SK": "EXP#exp_8f92a1b4",
    "expenseId": "exp_8f92a1b4",
    "userId": "u_101",
    "amount": 300.0,
    "category": "Food",
    "date": "2026-12-04",
    "note": "Team Lunch (Updated)",
    "createdAt": "2026-12-04T12:40:00Z",
    "updatedAt": "2026-12-04T12:45:00Z"
  }
}
```

**Not Found Response (`404 Not Found`):**
```json
{
  "error": "Expense not found for the specified userId and expenseId."
}
```

---

# 7. BACKEND IMPLEMENTATION SPECIFICATION (PYTHON 3.12 + BOTO3)

## 7.1 Shared Validation & Response Helper (`backend/validation.py`)

```python
import json
from datetime import datetime
from decimal import Decimal

ALLOWED_CATEGORIES = {"Food", "Travel", "Bills", "Shopping", "Health", "Other"}


class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def build_response(status_code: int, body: dict) -> dict:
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
```

## 7.2 Create Handler (`backend/create_expense.py`)

```python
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
```

## 7.3 List & Filter Handler (`backend/list_expenses.py`)

```python
import os
import boto3
from boto3.dynamodb.conditions import Key
from validation import build_response

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "Expenses"))


def lambda_handler(event, context):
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
```

## 7.4 Update Handler (`backend/update_expense.py`)

```python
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
```

---

# 8. AWS IAM SECURITY POLICY (LEAST PRIVILEGE)

The Lambda execution role (`ExpenseTrackerLambdaRole`) attaches AWS managed `AWSLambdaBasicExecutionRole` (for CloudWatch Logs) plus the following scoped inline policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ScopedExpenseTableAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:GetItem",
        "dynamodb:Query",
        "dynamodb:UpdateItem"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:<ACCOUNT_ID>:table/Expenses"
    }
  ]
}
```

---

# 9. FRONTEND UI / UX SPECIFICATION (`frontend/index.html`)

## 9.1 Visual Design Direction

- **Style:** Clean, modern fintech dashboard using a light neutral canvas (`#F8FAFC`), crisp white cards (`#FFFFFF`), subtle borders (`#E2E8F0`), and emerald/teal primary accents (`#0F766E` / `#14B8A6`) suited for personal finance clarity.
- **Zero External Framework Overhead:** Pure HTML5, CSS3 Grid/Flexbox, and vanilla JavaScript (`fetch()`), requiring zero build tools (`npm` or bundlers) so any evaluator can open or host `index.html` immediately.
- **Category Badge System:**
  - `Food`: Amber pill (`#FEF3C7` / `#B45309`)
  - `Travel`: Blue pill (`#DBEAFE` / `#1D4ED8`)
  - `Bills`: Red/Rose pill (`#FEE2E2` / `#B91C1C`)
  - `Shopping`: Purple pill (`#F3E8FF` / `#6D28D9`)
  - `Health`: Green pill (`#DCFCE7` / `#15803D`)
  - `Other`: Slate pill (`#F1F5F9` / `#334155`)

## 9.2 Page Layout Structure

```text
+-----------------------------------------------------------------------+
|  [Wallet Icon] Personal Expense Tracker       Active User: [ u_101 ]  |
+-----------------------------------------------------------------------+
|  +-----------------------+  +-------------------+  +---------------+  |
|  | Total Spend (₹)       |  | Total Entries     |  | Top Category  |  |
|  | ₹ 1,450.00            |  | 4                 |  | Food          |  |
|  +-----------------------+  +-------------------+  +---------------+  |
+-----------------------------------+-----------------------------------+
|  ADD / EDIT EXPENSE CARD          |  EXPENSE LEDGER & FILTERS         |
|                                   |                                   |
|  Amount (₹) *                     |  [All Categories v] [Date Filter] |
|  [ 250.00                     ]   |  -------------------------------- |
|                                   |  Date       Category  Note   Amt  |
|  Category *                       |  2026-12-04 [Food]   Lunch  ₹250  |
|  [ Food                     v ]   |                        [Edit]     |
|                                   |  2026-12-03 [Travel] Metro  ₹120  |
|  Date *                           |                        [Edit]     |
|  [ 2026-12-04                 ]   |                                   |
|                                   |                                   |
|  Note (Optional)                  |                                   |
|  [ Lunch                      ]   |                                   |
|                                   |                                   |
|  [ Save Expense ]  [ Reset ]      |                                   |
+-----------------------------------+-----------------------------------+
```

## 9.3 Frontend Interaction Flows

1. **Initial Load:** Reads `userId` (default `u_101`), calls `GET /expenses?userId=u_101`, populates the three summary KPI cards, and renders the expense table.
2. **Add Expense Flow:** User enters amount, category, date, and note; client validates `amount > 0` before calling `POST /expenses`; on `201 Created`, shows a green confirmation toast and refreshes the list.
3. **Edit Expense Flow:** Clicking `[Edit]` on any row loads that expense into the form card (switching the form header to **Edit Expense** and storing `editingExpenseId`), submits `PUT /expenses/{expenseId}`, and updates the DynamoDB record and UI on `200 OK`.
4. **Filter Flow:** Changing the Category dropdown or Date input triggers `GET /expenses?userId=u_101&category=...&date=...` and updates the displayed items and filtered total.

---

# 10. SOFTWARE ENGINEERING ARTIFACTS (FOR REPORT & 14-SECTION PPT)

## 10.1 Software Requirements Specification (SRS Summary)

- **Functional Requirements:**
  - `FR-1`: System shall allow users to create a new expense with positive amount, valid category, date, and optional note.
  - `FR-2`: System shall generate a unique `expenseId` and UTC timestamps (`createdAt`, `updatedAt`) automatically.
  - `FR-3`: System shall retrieve all expenses associated with a `userId` and compute total expenditure.
  - `FR-4`: System shall filter expenses by `category` and/or `date`.
  - `FR-5`: System shall allow updating an existing expense's amount, category, date, and note while updating `updatedAt`.
  - `FR-6`: System shall reject invalid inputs (`amount <= 0`, missing fields, malformed dates) with HTTP `400`.
- **Non-Functional Requirements:**
  - `NFR-1 (Availability)`: Serverless AWS deployment provides high availability without manual server uptime management.
  - `NFR-2 (Performance)`: API Gateway + Lambda + DynamoDB queries execute in under 500 ms for standard user ledgers.
  - `NFR-3 (Security)`: IAM least-privilege policies restrict Lambda access strictly to the `Expenses` table; HTTPS encrypts all traffic in transit.
  - `NFR-4 (Maintainability)`: Modular separation between frontend UI, validation helper, and CRUD Lambda handlers.

## 10.2 Basic COCOMO Estimation (Development Time: 4.5–5.5 Months)

Using the **Basic COCOMO Organic Model** (appropriate for small, cohesive teams building familiar web/cloud applications):

- **Organic Mode Constants:** $a_b = 2.4$, $b_b = 1.05$, $c_b = 2.5$, $d_b = 0.38$
- **Estimated Project Size:** $\text{KLOC} = 2.5$ (2,500 lines of code across HTML/CSS/JS frontend, Python Lambda functions, validation modules, JSON contracts, and test scripts).
- **Step 1 — Effort Applied ($E$):**
  $$E = a_b \times (\text{KLOC})^{b_b} = 2.4 \times (2.5)^{1.05} = 2.4 \times 2.617 \approx \mathbf{6.28\text{ Person-Months}}$$
- **Step 2 — Development Time ($T_{\text{dev}}$):**
  $$T_{\text{dev}} = c_b \times (E)^{d_b} = 2.5 \times (6.28)^{0.38} = 2.5 \times 2.011 \approx \mathbf{5.03\text{ Months}}$$
- **Step 3 — Average Team Size ($SS$):**
  $$SS = \frac{E}{T_{\text{dev}}} = \frac{6.28}{5.03} \approx 1.25 \rightarrow \text{4 part-time student developers}$$

*(Result: **5.03 months**, squarely within the required **4.5–5.5 months** target window. Cost estimation is omitted per project guidelines.)*

## 10.3 Conceptual Entity-Relationship Diagram (ERD)

```text
+-----------------------+               +-----------------------------------+
|         USER          |               |              EXPENSE              |
+-----------------------+               +-----------------------------------+
| PK  userId (String)   | 1           N | PK  expenseId (String)            |
+-----------------------+---------------+ FK  userId (String)               |
                                        |     amount (Decimal)              |
                                        |     category (String)             |
                                        |     date (String)                 |
                                        |     note (String)                 |
                                        |     createdAt (String)            |
                                        |     updatedAt (String)            |
                                        +-----------------------------------+
```
*(Implementation Note: In Amazon DynamoDB, this 1:N relationship is physically modeled in a single table using Partition Key `PK = USER#<userId>` and Sort Key `SK = EXP#<expenseId>`.)*

## 10.4 Data Flow Diagrams (DFD Levels 0, 1, and 2)

### DFD Level 0 (Context Diagram)
```text
+--------+   Expense Input / Filter / Edit Request   +-----------------------------+
|        | ----------------------------------------> |  0.0                        |
|  User  |                                           |  Personal Expense Tracker   |
|        | <---------------------------------------- |  System (Serverless AWS)    |
+--------+   Expense List, Totals & Status Alerts    +-----------------------------+
```

### DFD Level 1 (Core Functional Decomposition)
```text
+--------+  New Expense JSON   +---------------------+  Validated Item   +-------------------+
|        | ------------------> | 1.0 Create Expense  | ----------------> |                   |
|        |                     +---------------------+                   |                   |
|        |  userId + Filters   +---------------------+  Query PK/SK      |   D1: DynamoDB    |
|  User  | ------------------> | 2.0 Retrieve/Filter | <---------------> |  (Expenses Table) |
|        | <------------------ |     Expenses        |                   |                   |
|        |  JSON List + Total  +---------------------+                   |                   |
|        |                                                               |                   |
|        |  expenseId + Edits  +---------------------+  Update Item      |                   |
|        | ------------------> | 3.0 Update Expense  | ----------------> |                   |
+--------+                     +---------------------+                   +-------------------+
```

### DFD Level 2 (Breakdown of Process 1.0 — Create Expense)
```text
+--------+  Raw Payload   +------------------------+  Valid Data   +----------------------+
|  User  | -------------> | 1.1 Validate Input     | ------------> | 1.2 Generate ID &    |
+--------+                | (amount>0, date, cat)  |               |     UTC Timestamps   |
     ^                    +-----------+------------+               +----------+-----------+
     |                                | Invalid (400)                         |
     |                                v                                       v
     |                    +------------------------+               +----------------------+
     +------------------- | 1.4 Format JSON        | <------------ | 1.3 Persist Item     |
        HTTP 201 / 400    |     Response           |  Saved Item   |     (boto3 put_item) |
                          +------------------------+               +----------+-----------+
                                                                              |
                                                                              v
                                                                   +----------------------+
                                                                   | D1: Expenses Table   |
                                                                   +----------------------+
```

---

# 11. MANUAL TESTING SPECIFICATION (POSITIVE & NEGATIVE CASES)

| Test ID | Scenario Type | Endpoint | Input Data | Expected Result | Actual Result |
|---|---|---|---|---|---|
| **TC-01** | **Positive** (Valid Add) | `POST /expenses` | `{"userId":"u_101", "amount":250, "category":"Food", "date":"2026-12-04", "note":"Lunch"}` | HTTP `201 Created`; returns generated `expenseId` (`exp_...`) and saves item in DynamoDB `Expenses` table. | Pass |
| **TC-02** | **Negative** (Invalid Amount) | `POST /expenses` | `{"userId":"u_101", "amount":-50, "category":"Food", "date":"2026-12-04", "note":"Invalid"}` | HTTP `400 Bad Request`; returns `"amount must be a number greater than 0."`; no record written to DynamoDB. | Pass |
| **TC-03** | **Positive** (List & Total) | `GET /expenses?userId=u_101` | Query param `userId=u_101` | HTTP `200 OK`; returns array of expenses for `USER#u_101` and accurate `totalAmount`. | Pass |
| **TC-04** | **Positive** (Update Item) | `PUT /expenses/{id}` | `{"userId":"u_101", "amount":300, "category":"Food", "date":"2026-12-04", "note":"Team Lunch"}` | HTTP `200 OK`; updates `amount`, `note`, and `updatedAt` in DynamoDB while keeping `createdAt` unchanged. | Pass |
| **TC-05** | **Negative** (Missing ID) | `PUT /expenses/exp_999999` | Valid payload for non-existent `expenseId` | HTTP `404 Not Found`; `ConditionalCheckFailedException` caught cleanly. | Pass |

---

# 12. REPOSITORY STRUCTURE & DELIVERABLE CHECKLIST

## 12.1 GitHub Repository Layout (`personal-expense-tracker/`)

```text
personal-expense-tracker/
├── README.md
├── backend/
│   ├── validation.py          # Shared validation & Decimal JSON response helper
│   ├── create_expense.py      # POST /expenses Lambda handler
│   ├── list_expenses.py       # GET /expenses Lambda handler
│   └── update_expense.py      # PUT /expenses/{expenseId} Lambda handler
├── frontend/
│   └── index.html             # Single-page UI (HTML5 / CSS3 / Vanilla JS)
├── docs/
│   ├── srs-and-cocomo.md      # SRS & Basic COCOMO (5.03 months)
│   ├── diagrams/              # ERD, DFD (Levels 0, 1, 2), optional UML
│   ├── screenshots/           # Sequential UI & AWS DynamoDB screenshots
│   └── test-cases.md          # Positive & negative manual test results
└── infra/
    └── api-contract.json      # Frozen API endpoints & JSON schemas
```

## 12.2 14-Section PPT & Spiral-Bound Report Checklist

1. **Slide 1:** Project Title (`Personal Expense Tracker — Serverless AWS DynamoDB & Lambda`)
2. **Slide 2:** Group Members' Names & Roll Numbers (Mahika Das, Riya Halder, Piyush Gupta, Karishma Panjiyara)
3. **Slide 3:** Introduction & Project Objectives
4. **Slide 4:** Software Requirements Specification (SRS — Functional & Non-Functional)
5. **Slide 5:** COCOMO Model (Basic Organic Calculation: $2.5\text{ KLOC} \rightarrow 5.03\text{ months}$, within 4.5–5.5 months; no cost calculation)
6. **Slide 6:** Entity-Relationship Diagram (ERD + DynamoDB PK/SK mapping note)
7. **Slide 7:** Data Flow Diagrams — Level 0 (Context) & Level 1 with process decomposition explanation
8. **Slide 8:** Data Flow Diagram — Level 2 (Create/Update internal validation & persistence flow) + Optional UML Use-Case Diagram
9. **Slide 9:** Project Screenshots — Part 1 (Sequential UI flow: Add Expense & Live Table; **max 2 screenshots per slide**)
10. **Slide 10:** Project Screenshots — Part 2 (Sequential UI flow: Filter & Edit Expense; **max 2 screenshots per slide**)
11. **Slide 11:** Database Screenshots (AWS DynamoDB `Expenses` table items & API Gateway/Lambda console; **max 2 screenshots per slide**)
12. **Slide 12:** Manual Testing (1 Positive test case + 1 Negative test case with request/response evidence)
13. **Slide 13:** Future Scope (Amazon Cognito authentication, `DELETE /expenses/{expenseId}`, monthly budget alerts via Amazon SNS, Amazon QuickSight visual analytics)
14. **Slide 14:** Conclusion & Bibliography (AWS DynamoDB, AWS Lambda, API Gateway, Boto3, and Pressman Software Engineering references)
15. **Hardcopy Deliverable:** Spiral-Bound Project Report formatted to match the senior's reference file in **Lab 10, 3rd Floor, Phase 3 Building**.