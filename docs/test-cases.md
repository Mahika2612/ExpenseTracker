# Manual Testing Specification (Positive & Negative Cases)

> **Live API Base URL:** `https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com`  
> **Reference Live Evidence:** [api-test-evidence.md](file:///d:/ExpenseTracker/docs/api-test-evidence.md)

| Test ID | Scenario Type | Feature / Endpoint | Input Data | Expected Result | Status |
|---|---|---|---|---|---|
| **TC-01** | **Positive** (Valid Add Expense) | `POST /expenses` | `{"userId":"qa_riya_1796721287", "type":"expense", "amount":250, "category":"Food", "date":"2026-12-04", "note":"Lunch"}` | HTTP `201 Created`; returns generated `expenseId` (`exp_...`) and saves item in DynamoDB `Expenses` table. | Pass (Live API) |
| **TC-02** | **Negative** (Invalid Amount) | `POST /expenses` | `{"userId":"qa_riya_1796721287", "amount":-50, "category":"Food", "date":"2026-12-04", "note":"Invalid"}` | HTTP `400 Bad Request`; returns `"amount must be a number greater than 0."`; no record written to DynamoDB. | Pass (Live API) |
| **TC-03** | **Positive** (List & Net Summary) | `GET /expenses?userId=...` | Query param `userId=qa_riya_1796721287` | HTTP `200 OK`; returns `items`, `totalIncome`, `totalExpense`, and `netIncome`. | Blocked (Live `list_expenses` returned `500`; pending IAM/Lambda check) |
| **TC-04** | **Positive** (Update Item) | `PUT /expenses/{id}` | `{"userId":"qa_riya_1796721287", "amount":300, "category":"Food", "date":"2026-12-04", "note":"Team Lunch"}` | HTTP `200 OK`; updates `amount`, `note`, and `updatedAt` in DynamoDB while keeping `createdAt` unchanged. | Pass (Live API) |
| **TC-05** | **Negative** (Missing ID) | `PUT /expenses/exp_99999999` | Valid payload for non-existent `expenseId` | HTTP `404 Not Found`; `ConditionalCheckFailedException` caught cleanly. | Pass (Live API) |
| **TC-06** | **Positive** (User Registration) | `POST /auth/register` | `{"userId":"qa_riya_1796721287", "name":"Riya QA", "password":"..."}` | HTTP `201 Created`; stores salted PBKDF2 hash under `PK=USER#<userId>`, `SK=PROFILE`. | Pass (Live API) |
| **TC-07** | **Negative** (Duplicate User) | `POST /auth/register` | Existing `userId` | HTTP `409 Conflict`; returns `"An account with this User ID already exists."` | Pass (Live API) |
| **TC-08** | **Positive** (User Login) | `POST /auth/login` | Valid `userId` and `password` | HTTP `200 OK`; returns user profile and opens FinLedger Overview. | Pass (Live API) |
| **TC-09** | **Negative** (Wrong Password) | `POST /auth/login` | Valid `userId` with wrong `password` | HTTP `401 Unauthorized`; returns `"Invalid User ID or password."` | Pass (Live API) |
| **TC-10** | **Positive** (Add Income) | `POST /expenses` | `{"userId":"qa_riya_1796721287", "type":"income", "amount":1500, "category":"Pocket Money", "date":"2026-12-04", "note":"Allowance"}` | HTTP `201 Created`; generates `inc_...` ID and stores under `SK=INC#inc_...`. | Pass (Live API) |
| **TC-11** | **Positive** (UI Budget & Theme) | `frontend/index.html` | Set category budget (`Food: 4000`), add Savings Jar, toggle Light/Dark mode, export CSV | Budget progress bar updates, jar ring renders, theme persists in `localStorage`, CSV downloads cleanly. | Ready for Browser QA |
| **TC-12** | **Positive** (Quick-Add, Split & Bills) | `frontend/index.html` | Quick-Add drawer (`₹500`), Split Bill (`1200 / 4`), Recurring Bill **Mark Paid** | Logs `₹300` split share and `Recurring: <Bill>` directly via `POST /expenses`. | Ready for Browser QA |
