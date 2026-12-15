cat << 'EOF' > docs/checkpoints/week13-notes.md
# Week 13 Checkpoint: Integrated Application

* **Project:** SplitMate - Shared Expenses & Group Budget Tracker
* **Team:** Vladyslav Olefir (`YGetch`), Daryna Nevska (`dn5973568-create`)
* **Date of checkpoint:** December 2026
* **Repository:** https://github.com/YGetch/splitmate

## 1. Completed Functionality (Vladyslav Olefir)

* **Group Member Management (`src/routes/members.js`, `src/views/groups/members.ejs`):**
  * Restricted to the group `creator` via role-checking middleware (`403 Forbidden` for regular members and non-members).
  * Supports adding existing registered users by email with validation against duplicate membership and unknown accounts.
  * Supports removing members with confirmation and referential integrity protection: the group creator and any member linked to existing expenses or expense shares cannot be removed, returning a clear user-facing error message instead of an unhandled SQLite constraint failure.
* **Net Balance & Debt Settlement Calculation (`src/services/balance.js`, `src/services/settle.js`, `src/routes/balance.js`, `src/views/groups/balance.ejs`):**
  * Computes each member's total paid amount, total owed shares, and net balance in integer cents (`paid_cents - owed_cents`) directly from SQLite records.
  * Implements a greedy debt-simplification algorithm (`settle.js`) that matches debtors and creditors to produce the minimum set of settlement transfers (e.g., `John pays Alex 20.00 EUR`).
  * Verified with 4 automated unit tests in `tests/settle.test.js` (`node --test "tests/*.test.js"`, 4/4 passing).
* **Theme Preference Cookie (`src/middleware/theme.js`, `src/routes/preferences.js`, `public/css/theme.css`):**
  * Implemented a non-sensitive `theme` cookie supporting `light`, `dark`, and `auto` modes via a header selector (`POST /preferences/theme` using the Post/Redirect/Get pattern).
  * Enforces strict server-side allowlist validation so any tampered or malformed cookie value safely falls back to `auto`, with `HttpOnly` and `SameSite=Lax` flags enabled.
* **Security Hardening & Negative Security Tests (`docs/checkpoints/week13-security-tests.md`):**
  * Verified CSRF token enforcement on state-changing `POST` requests, parameterized SQLite queries against SQL injection, EJS HTML auto-escaping against stored XSS, session ID regeneration on login, and route-level access control (`S1`-`S10`).

## 2. Integrated Functionality (Daryna Nevska)

* **Expense CRUD & Receipt Uploads:** Full Create, Read, Update, and Delete workflows for expenses using Post/Redirect/Get (PRG), delete confirmation, equal/custom share splitting, and optional receipt image uploads (`multer` with MIME-type and size checks).
* **Category Management & Multi-Criteria Filtering:** Creator-only category management and multi-criteria search/filtering across joined tables (`expenses`, `categories`, `users`, `expense_shares`) by category, payer, participant, keyword, year, month, and amount sorting.
* **Reporting & Responsive Styling:** Category expenditure aggregation, print-friendly group summary report (`@media print`), and responsive CSS layouts for `360px`, `768px`, and `1280px` viewports.
EOF