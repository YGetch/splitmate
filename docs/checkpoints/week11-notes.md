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
- 403 Forbidden - displayed when a user attempts to access a page without the required permissions.
- 404 Not Found - displayed when a requested page does not exist.

The site map was created using diagrams.net and illustrates the website structure and access permissions for each user area.

![Figure 1. SplitMate Website Sitemap](../wireframes/01-sitemap.png)

## 5. Wireframes

<<<<<<< HEAD
The wireframes for the SplitMate application were created using diagrams.net. They represent the planned user interface and demonstrate the main functionality and layout across dekstop and mobile viewports. All exported images are stored in `docs/wireframes/`.
=======
The wireframes for the SplitMate application were created using diagrams.net. They represent the planned user interface and demonstrate the main functionality and layout across desktop and mobile viewports. All exported images are stored in `docs/wireframes/`.
>>>>>>> e08af8fd3703f4e6e6e18665f5f2e117a95ddfbd

### 5.1. Login and Registration
This wireframe illustrates the authentication interface, including the login and registration forms. It represents the public area of the application, which is accessible without authentication.

<<<<<<< HEAD
![Figure 2a. Login and Registration dekstop](../wireframes/02-auth-dekstop.png)
=======
![Figure 2a. Login and Registration Desktop](../wireframes/02-auth-desktop.png)
>>>>>>> e08af8fd3703f4e6e6e18665f5f2e117a95ddfbd
![Figure 2b. Login and Registration Mobile](../wireframes/03-auth-mobile.png)

### 5.2. Groups List
The list of the user's groups with a button for creating a new group and the main navigation menu (Dashboard, My Groups, Reports, Settings, Log Out).

<<<<<<< HEAD
![Figure 3. Groups List dekstop](../wireframes/06-groups-dekstop.png)
=======
![Figure 3. Groups List Desktop](../wireframes/06-groups-desktop.png)
>>>>>>> e08af8fd3703f4e6e6e18665f5f2e117a95ddfbd

### 5.3. Group Dashboard
The main screen of a group. It contains summary cards (total expenses, the user's share, the user's balance), a filter panel (amount sort, category, description, payer, participants, year, month), a table of expenses with View, Edit and Delete actions, the "Current Balances" and "Who owes whom" blocks, and a button for the printable report. The mobile version shows the same information in a single column with a "Filters" button.

<<<<<<< HEAD
![Figure 4a. Group Dashboard dekstop](../wireframes/04-dashboard-dekstop.png)
![Figure 4b. Group Dashboard Mobile](../wireframes/05-dashboard-mobile.png)

### 5.4. Add Expense
The form for recording a new shared expense: name, amount, category, date, payer, description, an optional receipt photo, and the split between participants (checkboxes for equal split or custom shares per person). The wireframe also shows validation messages: a general message at the top of the form and messages under the fields. The mobile version is a simplified single-column version of the same form.

![Figure 5a. Add Expense dekstop](../wireframes/07-add-expense-dekstop.png)
=======
![Figure 4a. Group Dashboard Desktop](../wireframes/04-dashboard-desktop.png)
![Figure 4b. Group Dashboard Mobile](../wireframes/05-dashboard-mobile.png)

### 5.4. Add Expense
The form for recording a new shared expense: name, amount, category, date, payer, description, an optional receipt photo, and the split between participants (checkboxes for equal split or custom shares per person). The wireframe also shows validation messages: a general message at the top of the form and messages under the fields. The mobile version is a single-column version of the same form.

![Figure 5a. Add Expense Desktop](../wireframes/07-add-expense-desktop.png)
>>>>>>> e08af8fd3703f4e6e6e18665f5f2e117a95ddfbd
![Figure 5b. Add Expense Mobile](../wireframes/08-add-expense-mobile.png)

### 5.5. Printable Report
A summary of the group's expenses for a selected period: group name, report period, summary cards (total expenses, number of expenses, group members), the table of expenses with a total row, and a button for printing. It will use the print stylesheet (`@media print`).

<<<<<<< HEAD
![Figure 6a. Printable Report dekstop](../wireframes/09-report-dekstop.png)
=======
![Figure 6a. Printable Report Desktop](../wireframes/09-report-desktop.png)
>>>>>>> e08af8fd3703f4e6e6e18665f5f2e117a95ddfbd
![Figure 6b. Printable Report Mobile](../wireframes/10-report-mobile.png)