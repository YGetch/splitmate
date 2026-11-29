# Week 11 Checkpoint: Planning and Design

* **Project:** SplitMate - Shared Expenses & Group Budget Tracker
* **Team:** Vladyslav Olefir, Daryna Nevska
* **Date of checkpoint:** 27 November 2026
* **Repository:** https://github.com/YGetch/splitmate

## 1. Technology Choices

* Runtime and backend: Node.js with Express.js (modular routing, middleware, Post/Redirect/Get pattern).
* Templates and frontend: EJS server-side templates (shared partials for header, navigation, and footer; automatic output escaping against XSS) and external responsive CSS3 to be tested at 360px, 768px, and 1280px, plus a print stylesheet (`@media print`).
* Database: SQLite via the `better-sqlite3` driver using parameterized queries against SQL injection and enforced foreign keys.
* Security and utilities: `bcrypt` for password hashing, `express-session` for session management and session ID regeneration on login, custom CSRF token middleware, `multer` for receipt image uploads, and `cookie-parser` for a non-sensitive theme preference cookie.
* Version control: Git and GitHub (`https://github.com/YGetch/splitmate`).

## 2. Relational Data Model (ER Diagram)

The database schema (`database/schema.sql`) includes 6 relational tables with primary keys, foreign keys, `UNIQUE` and `CHECK` constraints, and referential actions:

* `ON DELETE CASCADE` when a group is removed (its members, categories, expenses and shares are removed with it).
* `ON DELETE RESTRICT` to prevent deleting categories, users or members that are linked to existing expenses.
* Composite foreign keys guarantee that the category of an expense belongs to the same group and that the payer is a member of that group.
* The rule that the shares of one expense add up to its amount cannot be expressed as a foreign key and is checked in the application code.
* The role (`creator` or `member`) is stored per group in `group_members`, because one user can be the creator of one group and an ordinary member of another.
* Money is stored as integer cents (`amount_cents`, `share_cents`) to avoid floating-point rounding errors in balance calculation.
* `expense_shares` stores who owes what for each expense; it is the basis of the "who owes whom" balance.

```mermaid
erDiagram
    USERS ||--o{ GROUPS : "creates"
    USERS ||--o{ GROUP_MEMBERS : "joins"
    GROUPS ||--o{ GROUP_MEMBERS : "has"
    GROUPS ||--o{ CATEGORIES : "defines"
    GROUPS ||--o{ EXPENSES : "tracks"
    CATEGORIES ||--o{ EXPENSES : "classifies"
    USERS ||--o{ EXPENSES : "pays"
    EXPENSES ||--o{ EXPENSE_SHARES : "is split into"
    USERS ||--o{ EXPENSE_SHARES : "owes"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        datetime created_at
    }
    GROUPS {
        int id PK
        string title
        string description
        string currency
        int created_by FK
        datetime created_at
    }
    GROUP_MEMBERS {
        int id PK
        int group_id FK
        int user_id FK
        string role
        datetime joined_at
    }
    CATEGORIES {
        int id PK
        int group_id FK
        string name
    }
    EXPENSES {
        int id PK
        int group_id FK
        int category_id FK
        int paid_by FK
        string title
        int amount_cents
        date expense_date
        string receipt_path
        string notes
        datetime created_at
    }
    EXPENSE_SHARES {
        int id PK
        int expense_id FK
        int user_id FK
        int share_cents
    }
```

## 3. Work Plan (Weeks 11-14)

* Week 11 (Planning & Design): tech stack, SQLite schema and ER diagram (Vladyslav); site map and wireframes (Daryna).
* Week 12 (Database & Core Backend), by 1 December: initialize SQLite DB with seed data, user registration/login (bcrypt, sessions), role middleware, first working CRUD flow.
* Week 13 (Integrated Application), by 1 December: expense CRUD (PRG + delete confirmation), receipt uploads (multer), multi-criteria JOIN search, debt balance calculation, preference cookie, print report, CSRF/XSS/SQLi protections, responsive CSS.
* Week 14 (Testing & Release), before the submission deadline on 14 December: full test matrix, W3C HTML/CSS validation, clean-install ZIP check, technical report (6-10 pages), slides, 3-minute demo video.



## 4. Site Map and Access Levels

The SplitMate website is divided into three access areas according to user permissions.

### 4.1. Public Area (No Login Required)
- Home Page
- Registration Page
- Login Page

### 4.2. Authenticated Users Area (Login Required)
- Groups List
- Group Page (balance overview and expense filters)
- Add Expense
- View Expense
- Edit Expense
- Delete Expense
- Printable Report

### 4.3. Group Creator Only Area
- Participants Management
- Categories Management
- Delete Group

### 4.4. Error Pages
- 403 Forbidden  displayed when a user attempts to access a page without the required permissions.
- 404 Not Found  displayed when a requested page does not exist.

The site map was created using diagrams.net and illustrates the website structure and access permissions for each user area.

**Figure 1. SplitMate Website Sitemap.**

## 5. Wireframes

*To be added (Daryna): key pages saved in `docs/wireframes/` and listed here.*

The wireframes for the SplitMate application were created using diagrams.net. They represent the planned user interface and demonstrate the main functionality and layout of the application.

Both desktop and mobile versions were designed to ensure that the application will be accessible and convenient to use on different screen sizes.

The following key interface screens were designed:

5.1. Login and Registration

This wireframe illustrates the authentication interface, including the login and registration forms. It represents the public area of the application, which is accessible without authentication.

5.2. Group Dashboard

The Group Dashboard provides an overview of shared expenses, group members and financial balances. Both desktop and mobile layouts were prepared to demonstrate responsive design.

5.3. Add Expense

This screen allows authenticated users to record a new shared expense by entering its details, amount, payer and relevant information.

5.4. Printable Report

The Printable Report wireframe demonstrates how users will be able to view and print a summary of group expenses and financial information.

Wireframe files:

All exported PNG images are stored in the docs/wireframes/ directory of the GitHub repository.

The wireframes will serve as the visual reference during frontend development and implementation in Week 12 and Week 13.

Figure 2. Login and Registration Desktop.

Figure 3. Group Dashboard Desktop and Mobile.

Figure 4. Add Expense Desktop and Mobile.

Figure 5. Printable Report Desktop and Mobile.
