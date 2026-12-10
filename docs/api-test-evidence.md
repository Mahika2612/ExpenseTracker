# Live API Payload Verification Evidence (PPT Slide 12 & Report)

- **Base URL:** `https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com`
- **Region:** `ap-south-1` (Mumbai)
- **Tested By:** Riya Halder (Backend Validation & API Testing)
- **Test Date (UTC):** `2026-12-08`
- **Isolated Test Account:** `qa_riya_1796721287`

---

## 1. Summary Table

| Test ID | Scenario | Type | Method & Endpoint | Expected HTTP | Actual HTTP | Status |
|---|---|---|---|---|---|---|
| **API-01** | Register new user | Positive | `POST /auth/register` | `201` | `201` | Pass |
| **API-02** | Duplicate user registration | Negative | `POST /auth/register` | `409` | `409` | Pass |
| **API-03** | Login with valid credentials | Positive | `POST /auth/login` | `200` | `200` | Pass |
| **API-04** | Login with wrong password | Negative | `POST /auth/login` | `401` | `401` | Pass |
| **API-05** | Create expense entry | Positive | `POST /expenses` | `201` | `201` | Pass |
| **API-06** | Create income entry | Positive | `POST /expenses` | `201` | `201` | Pass |
| **API-07** | Create expense with negative amount (`-50`) | Negative | `POST /expenses` | `400` | `400` | Pass |
| **API-08** | Create expense with malformed JSON body | Negative | `POST /expenses` | `400` | `400` | Pass |
| **API-09** | List & summarize expenses (`?userId=...`) | Positive | `GET /expenses?userId=qa_riya_1796721287` | `200` | `500` | **Issue Found (AWS Lambda/IAM)** |
| **API-10** | List expenses without `userId` | Negative | `GET /expenses` | `400` | `400` | Pass |
| **API-11** | Update existing expense | Positive | `PUT /expenses/exp_dd7d073f` | `200` | `200` | Pass |
| **API-12** | Update non-existent expense ID | Negative | `PUT /expenses/exp_99999999` | `404` | `404` | Pass |

> **Note on API-09 (`500 Internal Server Error`):** `GET /expenses` returns `400` cleanly when `userId` is omitted (API-10), confirming routing and input validation work, while any `GET /expenses?userId=...` query returns `500` on the live AWS deployment. Team Lead (Mahika) should check CloudWatch Logs for the `list_expenses` Lambda and verify `dynamodb:Query` on `ExpenseTrackerLambdaRole` / deployed code.

---

## 2. Exact Request & Response Payloads

### API-01 — Register New User (`201 Created`, Positive)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/auth/register`
```json
{
  "userId": "qa_riya_1796721287",
  "name": "Riya QA",
  "password": "<redacted>"
}
```
**Response (`201 Created`):**
```json
{
  "message": "Account created successfully",
  "user": {
    "userId": "qa_riya_1796721287",
    "name": "Riya QA"
  }
}
```

### API-02 — Duplicate User Registration (`409 Conflict`, Negative)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/auth/register`
```json
{
  "userId": "qa_riya_1796721287",
  "name": "Riya QA",
  "password": "<redacted>"
}
```
**Response (`409 Conflict`):**
```json
{
  "error": "An account with this User ID already exists."
}
```

### API-03 — Login Valid Credentials (`200 OK`, Positive)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/auth/login`
```json
{
  "userId": "qa_riya_1796721287",
  "password": "<redacted>"
}
```
**Response (`200 OK`):**
```json
{
  "message": "Login successful",
  "user": {
    "userId": "qa_riya_1796721287",
    "name": "Riya QA"
  }
}
```

### API-04 — Login Invalid Password (`401 Unauthorized`, Negative)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/auth/login`
```json
{
  "userId": "qa_riya_1796721287",
  "password": "<wrong-password>"
}
```
**Response (`401 Unauthorized`):**
```json
{
  "error": "Invalid User ID or password."
}
```

### API-05 — Create Expense (`201 Created`, Positive)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses`
```json
{
  "userId": "qa_riya_1796721287",
  "type": "expense",
  "amount": 250,
  "category": "Food",
  "date": "2026-12-08",
  "note": "Lunch"
}
```
**Response (`201 Created`):**
```json
{
  "message": "Expense created successfully",
  "item": {
    "PK": "USER#qa_riya_1796721287",
    "SK": "EXP#exp_dd7d073f",
    "expenseId": "exp_dd7d073f",
    "userId": "qa_riya_1796721287",
    "type": "expense",
    "amount": 250.0,
    "category": "Food",
    "date": "2026-12-08",
    "note": "Lunch",
    "createdAt": "2026-12-08T09:14:54Z",
    "updatedAt": "2026-12-08T09:14:54Z"
  }
}
```

### API-06 — Create Income (`201 Created`, Positive)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses`
```json
{
  "userId": "qa_riya_1796721287",
  "type": "income",
  "amount": 1500,
  "category": "Salary",
  "date": "2026-12-08",
  "note": "Internship Stipend"
}
```
**Response (`201 Created`):**
```json
{
  "message": "Income created successfully",
  "item": {
    "PK": "USER#qa_riya_1796721287",
    "SK": "INC#inc_8c951589",
    "expenseId": "inc_8c951589",
    "userId": "qa_riya_1796721287",
    "type": "income",
    "amount": 1500.0,
    "category": "Salary",
    "date": "2026-12-08",
    "note": "Internship Stipend",
    "createdAt": "2026-12-08T09:14:54Z",
    "updatedAt": "2026-12-08T09:14:54Z"
  }
}
```

### API-07 — Create Expense Negative Amount (`400 Bad Request`, Negative)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses`
```json
{
  "userId": "qa_riya_1796721287",
  "type": "expense",
  "amount": -50,
  "category": "Food",
  "date": "2026-12-08",
  "note": "Invalid"
}
```
**Response (`400 Bad Request`):**
```json
{
  "error": "Validation failed",
  "details": [
    "amount must be a number greater than 0."
  ]
}
```

### API-08 — Create Expense Malformed JSON (`400 Bad Request`, Negative)
**Request:** `POST https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses`
```text
{invalid-json
```
**Response (`400 Bad Request`):**
```json
{
  "error": "Invalid JSON request body."
}
```

### API-09 — List & Summarize Expenses/Income (`500 Internal Server Error` Observed)
**Request:** `GET https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses?userId=qa_riya_1796721287`

**Response (`500 Internal Server Error`):**
```json
{
  "message": "Internal Server Error"
}
```

### API-10 — List Expenses Without `userId` (`400 Bad Request`, Negative)
**Request:** `GET https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses`

**Response (`400 Bad Request`):**
```json
{
  "error": "Query parameter 'userId' is required."
}
```

### API-11 — Update Existing Expense (`200 OK`, Positive)
**Request:** `PUT https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses/exp_dd7d073f`
```json
{
  "userId": "qa_riya_1796721287",
  "type": "expense",
  "amount": 300,
  "category": "Food",
  "date": "2026-12-08",
  "note": "Team Lunch (Updated)"
}
```
**Response (`200 OK`):**
```json
{
  "message": "Expense updated successfully",
  "item": {
    "amount": 300.0,
    "updatedAt": "2026-12-08T09:14:57Z",
    "SK": "EXP#exp_dd7d073f",
    "expenseId": "exp_dd7d073f",
    "userId": "qa_riya_1796721287",
    "type": "expense",
    "category": "Food",
    "date": "2026-12-08",
    "PK": "USER#qa_riya_1796721287",
    "createdAt": "2026-12-08T09:14:54Z",
    "note": "Team Lunch (Updated)"
  }
}
```

### API-12 — Update Non-Existent Expense (`404 Not Found`, Negative)
**Request:** `PUT https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com/expenses/exp_99999999`
```json
{
  "userId": "qa_riya_1796721287",
  "type": "expense",
  "amount": 300,
  "category": "Food",
  "date": "2026-12-08",
  "note": "Non-existent"
}
```
**Response (`404 Not Found`):**
```json
{
  "error": "Expense not found for the specified userId and expenseId."
}
```
