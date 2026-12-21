# SplitMate - Shared Expenses & Group Budget Tracker

## Purpose

SplitMate is a database-backed full-stack web application for tracking shared expenses in apartments, trips, and student groups. It centralizes group bills and receipt photos, supports multi-criteria expense filtering, provides a print-friendly summary report, and automatically calculates each member's net balance and the minimum set of transfers needed to settle debts ("who owes whom").

## Team and responsibilities

- **Vladyslav Olefir (`YGetch`):**
  - Relational SQLite schema (`database/schema.sql`) and seed initialization (`npm run db:init`).
  - Express application skeleton, user registration and login (`bcrypt`, `express-session` with session regeneration), CSRF protection middleware, and role-based access control (`creator` / `member`).
  - Group and member management (preventing removal of the creator or members linked to existing expenses), net balance aggregation (`src/services/balance.js`), greedy debt-simplification algorithm (`src/services/settle.js`), unit tests (`tests/settle.test.js`), `theme` preference cookie (`light` / `dark` / `auto`), negative security test matrix (`docs/checkpoints/week13-security-tests.md`), release documentation, and integration fix returning HTTP `400` on invalid receipt uploads.
- **Daryna Nevska (`dn5973568-create`):**
  - Site map and desktop/mobile wireframes (`docs/wireframes/`).
  - Full expense CRUD (create, view, edit, delete with confirmation and Post/Redirect/Get pattern) with equal cent-accurate participant splitting.
  - Group category management (`creator`-only), receipt image uploads (`multer`, JPG/PNG/WebP up to 5 MB), multi-criteria SQL `JOIN` filtering, group statistics, and printable report (`GET /groups/:id/report`, `@media print`).
- **Shared:**
  - Database schema design, shared EJS partials (`header.ejs`, `footer.ejs`), responsive CSS3 (`360px`, `768px`, `1280px`), testing, and documentation.

## Technology stack and versions

- **Runtime:** Node.js 22 LTS (verified on `v22.22.0`; native module `better-sqlite3` uses prebuilt binaries on Node.js 22 LTS and may fail to compile from source on non-LTS versions without Python/C++ build tools).
- **Backend dependencies (`package.json`):**
  - `express` `^5.3.0` (routing, middleware, static files)
  - `ejs` `^7.0.2` (server-side templates with automatic HTML escaping via `<%= ... %>`)
  - `better-sqlite3` `^13.2.0` (SQLite database driver)
  - `bcrypt` `^6.0.0` (password hashing)
  - `express-session` `^1.19.0` (session management)
  - `multer` `^2.5.0` (multipart receipt image upload handling)
- **Frontend:** External CSS3 (`public/css/style.css`, `public/css/theme.css`) and `@media print` stylesheet.
- **Version Control:** Git and GitHub (`https://github.com/YGetch/splitmate`).

### Project Structure

```text
splitmate/
├── database/          # SQLite schema (schema.sql) and locally generated splitmate.sqlite
├── docs/              # Weekly checkpoints, wireframes, screenshots, security tests, AI usage declaration
├── public/            # Static assets (CSS stylesheets)
├── src/
│   ├── db/            # Database connection (index.js) and initializer/seeder (init.js)
│   ├── middleware/    # auth.js, csrf.js, theme.js, upload.js
│   ├── routes/        # auth.js, balance.js, expenses.js, groups.js, members.js, preferences.js
│   ├── services/      # balance.js, settle.js
│   ├── views/         # EJS templates (expenses/, groups/, partials/, home, error)
│   └── app.js         # Express entry point
├── tests/             # Unit tests (settle.test.js)
├── uploads/           # Uploaded expense receipt images (ignored by Git except .gitkeep)
├── .env.example       # Reference list of optional environment variables
├── package.json       # Scripts and dependencies (ISC license)
├── package-lock.json  # Locked dependency tree
└── README.md          # Project documentation
```

## Installation and setup (step by step)

1. Verify that **Node.js 22 LTS** is installed:
   ```bash
   node -v
   ```
2. Clone the repository (or extract the submitted ZIP archive) and enter the project folder:
   ```bash
   git clone https://github.com/YGetch/splitmate.git
   cd splitmate
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. *(Optional)* Environment variables: the app works out of the box on port `3000` with SQLite stored at `./database/splitmate.sqlite`. `PORT`, `SESSION_SECRET`, and `DATABASE_PATH` can be passed in the shell (see `.env.example` for reference; `.env` files are not loaded automatically because `dotenv` is not used).
5. Initialize and seed the SQLite database:
   ```bash
   npm run db:init
   ```
6. Start the server:
   ```bash
   npm start
   ```
7. Open `http://localhost:3000` in your browser.

## Database creation (schema + seed)

The relational schema is defined in `database/schema.sql` across 6 normalized tables: `users`, `groups`, `group_members`, `categories`, `expenses`, and `expense_shares`.

- Monetary amounts are stored as integer cents (`amount_cents`, `share_cents`) to avoid floating-point rounding errors.
- Foreign-key enforcement (`PRAGMA foreign_keys = ON`) is enabled, including composite foreign keys, `ON DELETE CASCADE` for group deletion, and `ON DELETE RESTRICT` to prevent removing categories or members referenced by existing expenses.
- Running `npm run db:init` (executes `src/db/init.js`) creates or resets `./database/splitmate.sqlite` and populates it with clean demo data (group `FlatMates`, sample categories, expenses, and demo users).

## Demo accounts

All seeded demo accounts use the password `Demo1234!`:

| Role in `FlatMates` | Name | Email | Password |
| --- | --- | --- | --- |
| Group Creator (`creator`) | Alex | `alex@example.com` | `Demo1234!` |
| Group Member (`member`) | Maria | `maria@example.com` | `Demo1234!` |
| Group Member (`member`) | John | `john@example.com` | `Demo1234!` |

## Main features and roles

- **Public (unauthenticated):** Landing page, user registration (`bcrypt` password hashing, minimum 8 characters), and login (with session ID regeneration).
- **Group Creator (`creator`):** Edit or delete the group, add or remove group members (cannot delete the creator or members linked to existing expenses), create/edit/delete group categories (blocked with a user-facing message when linked to expenses), plus all Member features.
- **Group Member (`member`):**
  - View group overview, general statistics, and multi-criteria expense filters.
  - Full expense CRUD (add, view, edit, delete with confirmation and Post/Redirect/Get pattern) with equal cent-accurate splitting across selected participants (remainder cents are distributed evenly).
  - Optional receipt image upload (`multer`, JPG/PNG/WebP up to 5 MB). Invalid formats or oversized files return HTTP `400` with an inline form error instead of `500`. Receipts are served only to authenticated group members via `GET /groups/:id/expenses/:expenseId/receipt`.
  - View net member balances and simplified "who owes whom" transfer suggestions.
  - Open the printable group report (`GET /groups/:id/report`), styled with `@media print` to display a clean white layout containing the group header, generation date, General Statistics, Expenses table, and Average per Category (navigation, footer, and controls are hidden when printing).
- **Cross-cutting security & UX:** Custom synchronizer CSRF token validation on state-changing `POST` requests (`403` on missing/invalid token), parameterized SQLite queries, EJS HTML auto-escaping, server-side membership and role checks (`403`), `HttpOnly`/`SameSite=Lax` session cookie (8-hour lifetime), `x-powered-by` header disabled, and a server-validated `theme` cookie (`light` / `dark` / `auto`, falling back to `auto` on invalid values).

## Tests

- **Automated unit tests (`tests/settle.test.js`):**
  ```bash
  node --test "tests/*.test.js"
  ```
  All 4/4 tests pass (single debtor to multiple creditors, settled group, multiple debtors to single creditor, exact balance cancellation). Note: the default `npm test` script in `package.json` is an unconfigured placeholder; use the `node --test` command above.
- **Negative security tests (`docs/checkpoints/week13-security-tests.md`):** Test scenarios `S1`-`S10` covering CSRF rejection (`403`), SQL injection attempts, stored XSS escaping, foreign-group and role access blocking (`403`), unauthenticated redirect (`302`), session regeneration and cookie flags, `bcrypt` password storage, and tampered `theme` cookie fallback.
- **Manual functional & print checks:** Valid receipt upload and `.docx` rejection (`400` inline validation error), busy category deletion protection, empty-group filtering, and Print Preview (`Ctrl + P` rendering cleanly on a white background even when Dark mode is enabled).

## Known limitations

- **Equal split only:** Expenses are split evenly among selected participants (with remainder cents distributed); custom per-person share inputs are not implemented in the current release.
- **Printable report scope:** `/groups/:id/report` displays General Statistics, the Expenses table, and Average per Category. Settlement transfers ("who owes whom") are available on the separate Balance page.
- **Single currency per group:** No automatic multi-currency exchange rate conversion.
- **No payment processing:** Settlement transfers are displayed as instructions without a payment gateway or "mark as settled" transaction ledger.
- **Development session store & local cookies:** `express-session` uses the default in-memory store (sessions reset on server restart) and cookies are configured without the `Secure` flag for local `http://localhost` development. Production deployment requires HTTPS and a persistent session store.
- **Local receipt storage:** Uploaded receipt images are stored on disk in `uploads/`; replacing or deleting an expense does not delete the previous file from disk.
- **No automatic `.env` loading:** `dotenv` is not used; customize `PORT`, `SESSION_SECRET`, or `DATABASE_PATH` via shell environment variables.
- **Node.js runtime:** Verified on Node.js 22 LTS (`v22.22.0`); newer non-LTS versions may fail to compile `better-sqlite3` during `npm install`.

## Third-party packages, assets and references

- **npm runtime dependencies:** `express`, `ejs`, `better-sqlite3`, `bcrypt`, `express-session`, `multer` (versions pinned in `package.json` and `package-lock.json`; project licensed under `ISC`).
- **Assets:** No third-party stock photos or external icon libraries are bundled; stylesheets are custom-written (`public/css/style.css`, `public/css/theme.css`).
- **References:** MDN Web Docs (HTTP, cookies, CSS custom properties, `@media print`), Express.js documentation, EJS documentation, SQLite and `better-sqlite3` documentation, Multer documentation, and OWASP Cheat Sheets (CSRF, Session Management, Input Validation, File Upload).

## AI assistance declaration

Generative AI tools (Claude and Google Gemini) were used during development as coding, debugging, and documentation assistants — including Express route skeletons, schema/settlement algorithm refinement (`src/services/settle.js`), unit and security test templates, receipt-upload error handling review, and documentation editing. All code, queries, and tests were reviewed, integrated, and verified manually by the team. See `docs/ai-usage.md` for full details.