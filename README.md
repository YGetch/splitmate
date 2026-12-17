# SplitMate - Shared Expenses and Group Budget Tracker

SplitMate is a database-backed full-stack web application for tracking shared expenses in apartments, trips, and student groups, automatically calculating participant net balances and simplified "who owes whom" debt settlements.

## Team and Responsibilities

- **Vladyslav Olefir (`YGetch`):**
  - Relational SQLite schema (`database/schema.sql`), ER model, and database seed initialization (`npm run db:init`).
  - Express.js server setup, user registration and login (`bcrypt`, `express-session` with session regeneration), CSRF protection middleware, and role-based access control (`creator` vs `member`).
  - Group management, member management (with foreign-key expense protection), net balance aggregation (`src/services/balance.js`), greedy debt-simplification algorithm (`src/services/settle.js`) with unit tests (`tests/settle.test.js`), UI theme preference cookie (`light` / `dark` / `auto`), and negative security tests (`S1`-`S10`).
- **Daryna Nevska (`dn5973568-create`):**
  - Application site map and desktop/mobile wireframes (`docs/wireframes/`).
  - Expense CRUD workflows (create, view, edit, delete with confirmation and Post/Redirect/Get pattern) with equal or custom participant splits.
  - Group category management (`creator`-only), receipt image uploads (`multer` with MIME/size validation), multi-criteria SQL `JOIN` search and filtering, category expenditure aggregations, print-friendly summary report (`@media print`), and responsive CSS3 (`360px`, `768px`, `1280px`).

## Technology Stack

- **Backend:** Node.js, Express.js (modular routing, Post/Redirect/Get pattern)
- **View Engine & Frontend:** EJS server-side templates (automatic HTML escaping against XSS), external responsive CSS3, and `@media print` stylesheet
- **Database:** SQLite via `better-sqlite3` (`PRAGMA foreign_keys = ON`, parameterized queries, integer-cent monetary storage)
- **Security & Utilities:** `bcrypt`, `express-session`, custom synchronizer CSRF middleware, `multer`
- **Version Control:** Git and GitHub (`https://github.com/YGetch/splitmate`)

## Project Structure

```text
splitmate/
├── database/              # SQLite schema (schema.sql) and generated database file
├── docs/                  # Checkpoints (week10-14), wireframes, security tests, AI usage declaration
├── public/                # Static CSS stylesheets (style.css, theme.css)
├── src/
│   ├── middleware/        # Authentication, role checks, CSRF protection, theme cookie
│   ├── routes/            # Modular Express route handlers (auth, groups, members, balance, expenses, categories, preferences)
│   ├── services/          # Business logic (balance calculation, debt settlement algorithm)
│   ├── views/             # EJS templates and shared layout partials (header.ejs, footer.ejs)
│   ├── db/                # SQLite connection (index.js) and database initializer with demo data (init.js)
│   └── app.js             # Express application entry point
├── tests/                 # Automated unit tests (settle.test.js)
├── uploads/               # Uploaded expense receipt images
├── .env.example           # Environment variables template
├── package.json           # Dependencies and npm scripts
└── README.md              # Setup guide, demo accounts, and project documentation
```

## Local Setup and Clean-Install Instructions

Requirements: Node.js 22 or newer (developed with Node.js 26 LTS) and npm.

1. **Extract or clone the repository:**
```bash
git clone https://github.com/YGetch/splitmate.git
cd splitmate
```
2. **Install dependencies:**
```bash
npm install
```
3. **Environment variables (optional):** the application works without any configuration (port `3000`, database `./database/splitmate.sqlite`). `PORT`, `SESSION_SECRET` and `DATABASE_PATH` can be set in the shell; see `.env.example` for the names.

4. **Initialize and seed the database:**
```bash
npm run db:init
```
5. **Start the application:**
```bash
npm start
```
Open `http://localhost:3000` in your browser.

6. **Run automated unit tests (optional):**
```bash
node --test "tests/*.test.js"
```

## Demo Accounts

Running `npm run db:init` creates a clean database populated with a sample group and three demo accounts (all sharing the password `Demo1234!`):

| Role in Demo Group | Name | Email | Password |
| ------ | ------ | ------ | ------ |
| Group Creator (`creator`) | Alex | `alex@example.com` | `Demo1234!` |
| Group Member (`member`) | Maria | `maria@example.com` | `Demo1234!` |
| Group Member (`member`) | John | `john@example.com` | `Demo1234!` |

## Key Features and Known Limitations

- **Implemented Features:** User registration/login, role-based access control (`creator` vs `member`), group and member management, full expense CRUD with receipt image uploads, multi-criteria `JOIN` search and filtering, automatic net balance and minimum-transfer debt settlement ("who owes whom"), printable group report (`@media print`), and persistent `HttpOnly` theme preference cookie (`light`, `dark`, `auto`).
- **Known Limitations:**
  - Each group uses a single currency without automatic multi-currency exchange rate conversion.
  - Debt settlements are calculated and displayed as actionable instructions rather than recorded via a separate automated payment gateway.

## AI Usage Declaration

Generative AI tools (Claude and Google Gemini) were used during development as coding and documentation assistants for drafting Express.js route boilerplate, refining SQLite foreign-key constraints and the greedy debt-settlement algorithm (`src/services/settle.js`), creating test templates, and polishing documentation text. All generated code, queries, and security controls were manually reviewed, integrated, and verified through automated tests (`tests/settle.test.js`), browser DevTools inspection, and negative security testing (`docs/checkpoints/week13-security-tests.md`).
