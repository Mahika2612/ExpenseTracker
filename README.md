# Personal Expense Tracker (Serverless — AWS DynamoDB & Lambda)

A cloud-native, serverless web application built on **AWS Lambda (Python 3.12)**, **Amazon API Gateway (HTTP API)**, **Amazon DynamoDB**, and a zero-framework **HTML5 / CSS3 / Vanilla JavaScript** single-page frontend.

## Team Roles & Ownership

| Member | Role | Module Ownership |
|---|---|---|
| **Mahika Das** | Team Lead & Cloud Infrastructure Architect | DynamoDB (`Expenses`), IAM (`ExpenseTrackerLambdaRole`), Lambda handlers (`create_expense.py`, `list_expenses.py`, `update_expense.py`), API Gateway HTTP API, frozen API contract, GitHub repo management |
| **Riya Halder** | Backend Validation & Response Engineering | `backend/validation.py` (`validate_expense`, `build_response`, `DecimalEncoder`) |
| **Piyush Gupta** | Frontend UI & Quality Assurance Testing | `frontend/index.html`, manual test cases (`docs/test-cases.md`), UI & DynamoDB screenshots |
| **Karishma Panjiyara** | Documentation & System Modeling | `docs/srs-and-cocomo.md`, ERD, DFD Levels 0–2, 14-section PPT, Spiral-Bound Report |

## Repository Structure

```text
├── README.md
├── personal_expense_tracker_specification.md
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
├── infra/
│   ├── api-contract.json      # Frozen API endpoints & JSON schemas
│   └── iam-policy.json        # Least-privilege IAM inline policy for Lambda
└── tests/
    └── test_backend.py        # Unit tests for validation & Lambda handlers
```

## API Endpoints (`ap-south-1`)

- `POST /expenses` → `create_expense.lambda_handler` (`201 Created`)
- `GET /expenses?userId=<id>&category=<cat>&date=<YYYY-MM-DD>` → `list_expenses.lambda_handler` (`200 OK`)
- `PUT /expenses/{expenseId}` → `update_expense.lambda_handler` (`200 OK` / `404 Not Found`)

## Running Backend Unit Tests

```bash
python -m unittest discover -s tests -v
```
