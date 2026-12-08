# Software Requirements Specification (SRS) & Basic COCOMO Estimation

## 1. Functional Requirements

- **FR-1:** System shall allow users to create a new expense with positive amount, valid category (`Food`, `Travel`, `Bills`, `Shopping`, `Health`, `Other`), date (`YYYY-MM-DD`), and optional note.
- **FR-2:** System shall generate a unique `expenseId` (`exp_<8-hex>`) and UTC ISO-8601 timestamps (`createdAt`, `updatedAt`) automatically.
- **FR-3:** System shall retrieve all expenses associated with a `userId` and compute total expenditure.
- **FR-4:** System shall filter expenses by `category` and/or `date`.
- **FR-5:** System shall allow updating an existing expense's `amount`, `category`, `date`, and `note` while preserving `createdAt` and updating `updatedAt`.
- **FR-6:** System shall reject invalid inputs (`amount <= 0`, missing fields, invalid category, malformed dates) with HTTP `400 Bad Request`.

## 2. Non-Functional Requirements

- **NFR-1 (Availability):** Serverless AWS deployment provides high availability without manual server uptime management.
- **NFR-2 (Performance):** API Gateway + Lambda + DynamoDB queries execute in under 500 ms for standard user ledgers.
- **NFR-3 (Security):** IAM least-privilege policies restrict Lambda access strictly to the `Expenses` table; HTTPS encrypts all traffic in transit.
- **NFR-4 (Maintainability):** Modular separation between frontend UI, validation helper, and CRUD Lambda handlers.

## 3. Basic COCOMO Estimation (Organic Mode)

- **Constants:** $a_b = 2.4$, $b_b = 1.05$, $c_b = 2.5$, $d_b = 0.38$
- **Estimated Size:** $\text{KLOC} = 2.5$
- **Effort Applied ($E$):** $2.4 \times (2.5)^{1.05} \approx 6.28\text{ Person-Months}$
- **Development Time ($T_{\text{dev}}$):** $2.5 \times (6.28)^{0.38} \approx 5.03\text{ Months}$ (within 4.5–5.5 months target window)
- **Average Team Size ($SS$):** $6.28 / 5.03 \approx 1.25 \rightarrow 4$ part-time student developers

*(Cost estimation is omitted per project guidelines.)*
