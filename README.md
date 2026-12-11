# Personal Expense & Income Tracker — FinLedger (Serverless AWS)

A cloud-native, serverless personal finance web application built on **AWS Lambda (Python 3.12)**, **Amazon API Gateway (HTTP API)**, **Amazon DynamoDB**, and a zero-framework **HTML5 / CSS3 / Vanilla JavaScript** multi-page frontend.

## Team Roles & Ownership

| Member | Role | Module Ownership |
|---|---|---|
| **Mahika Das** | Team Lead & Cloud Infrastructure Architect | DynamoDB (`Expenses`), IAM (`ExpenseTrackerLambdaRole`), Lambda handlers (`auth.py`, `create_expense.py`, `list_expenses.py`, `update_expense.py`, `delete_expense.py`), API Gateway HTTP API, API contract, GitHub repo management |
| **Riya Halder** | Backend Validation & Response Engineering | `backend/validation.py` (`validate_expense`, `build_response`, `DecimalEncoder`), expanded unit tests, live API evidence (`docs/api-test-evidence.md`) |
| **Piyush Gupta** | Frontend UI, Public Deployment & QA Testing | `frontend/` (Overview, Transactions, Budgets & Goals, Analytics, Light/Dark mode), GitHub Pages / Vercel deployment setup, manual QA (`docs/test-cases.md`), sequential screenshots (`docs/screenshots/`) |
| **Karishma Panjiyara** | Documentation & System Modeling | `docs/srs-and-cocomo.md`, ERD, DFD Levels 0–2, 14-section PPT, Spiral-Bound Report |

## Repository Structure

```text
├── .github/workflows/
│   └── deploy-pages.yml       # GitHub Actions workflow to publish frontend/ to GitHub Pages
├── README.md
├── personal_expense_tracker_specification.md
├── backend/
│   ├── auth.py                # POST /auth/register & POST /auth/login (PBKDF2-HMAC-SHA256)
│   ├── validation.py          # Shared validation & Decimal JSON response helper
│   ├── create_expense.py      # POST /expenses Lambda handler (expense & income)
│   ├── list_expenses.py       # GET /expenses Lambda handler (items + netIncome summary)
│   ├── update_expense.py      # PUT /expenses/{expenseId} Lambda handler
│   └── delete_expense.py      # DELETE /expenses/{expenseId} Lambda handler
├── frontend/
│   ├── index.html             # Split-screen Login / Create Account page
│   ├── overview.html          # Overview KPIs, Monthly Budget Limit, Donut Chart & Recent Activity
│   ├── transactions.html      # Add/Edit Expense & Income, Split Bill, Filters, Search & CSV Export
│   ├── planning.html          # Category Budgets, Savings Jars & Recurring Bills
│   ├── analytics.html         # Monthly Income vs. Expenses SVG Bar Chart & Breakdowns
│   ├── css/styles.css         # Light/Dark CSS variables, responsive bento & table styling
│   └── js/                    # api.js, auth.js, overview.js, transactions.js, planning.js, analytics.js
├── docs/
│   ├── srs-and-cocomo.md      # SRS & Basic COCOMO (5.03 months)
│   ├── api-test-evidence.md   # Live API payload verification evidence
│   ├── diagrams/              # ERD, DFD (Levels 0, 1, 2), optional UML
│   ├── screenshots/           # Sequential UI & AWS DynamoDB screenshots (Slides 9–11)
│   └── test-cases.md          # Positive & negative manual + browser QA test results
├── infra/
│   ├── api-contract.json      # Frozen API endpoints & JSON schemas
│   └── iam-policy.json        # Least-privilege IAM inline policy for Lambda
└── tests/
    └── test_backend.py        # Unit tests for validation, auth & Lambda handlers
```

## API Endpoints (`ap-south-1`)

- `POST /auth/register` → `auth.lambda_handler` (`201 Created` / `409 Conflict`)
- `POST /auth/login` → `auth.lambda_handler` (`200 OK` / `401 Unauthorized`)
- `POST /expenses` → `create_expense.lambda_handler` (`201 Created`)
- `GET /expenses?userId=<id>&type=<expense|income>&category=<cat>&date=<YYYY-MM-DD>` → `list_expenses.lambda_handler` (`200 OK`)
- `PUT /expenses/{expenseId}` → `update_expense.lambda_handler` (`200 OK` / `404 Not Found`)
- `DELETE /expenses/{expenseId}?userId=<id>` → `delete_expense.lambda_handler` (`200 OK` / `404 Not Found`)

## Public Frontend Deployment (`frontend/`)

1. **GitHub Pages (automated via workflow):**
   - Merge the `piyush` branch into `main`.
   - In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
   - [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) publishes the `frontend/` directory automatically.
2. **Vercel (instant CLI deploy):**
   ```bash
   cd frontend
   npx vercel --prod
   ```
3. **Local Preview:**
   ```bash
   python -m http.server 8000 --directory frontend
   ```

## Running Backend Unit Tests

```bash
python -m unittest discover -s tests -v
```
