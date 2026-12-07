# Manual Testing Specification (Positive & Negative Cases)

| Test ID | Scenario Type | Endpoint | Input Data | Expected Result | Status |
|---|---|---|---|---|---|
| **TC-01** | **Positive** (Valid Add) | `POST /expenses` | `{"userId":"u_101", "amount":250, "category":"Food", "date":"2026-12-04", "note":"Lunch"}` | HTTP `201 Created`; returns generated `expenseId` (`exp_...`) and saves item in DynamoDB `Expenses` table. | Pending Live API |
| **TC-02** | **Negative** (Invalid Amount) | `POST /expenses` | `{"userId":"u_101", "amount":-50, "category":"Food", "date":"2026-12-04", "note":"Invalid"}` | HTTP `400 Bad Request`; returns `"amount must be a number greater than 0."`; no record written to DynamoDB. | Pending Live API |
| **TC-03** | **Positive** (List & Total) | `GET /expenses?userId=u_101` | Query param `userId=u_101` | HTTP `200 OK`; returns array of expenses for `USER#u_101` and accurate `totalAmount`. | Pending Live API |
| **TC-04** | **Positive** (Update Item) | `PUT /expenses/{id}` | `{"userId":"u_101", "amount":300, "category":"Food", "date":"2026-12-04", "note":"Team Lunch"}` | HTTP `200 OK`; updates `amount`, `note`, and `updatedAt` in DynamoDB while keeping `createdAt` unchanged. | Pending Live API |
| **TC-05** | **Negative** (Missing ID) | `PUT /expenses/exp_999999` | Valid payload for non-existent `expenseId` | HTTP `404 Not Found`; `ConditionalCheckFailedException` caught cleanly. | Pending Live API |
