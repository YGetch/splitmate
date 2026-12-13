# Week 12 Checkpoint: Database and Core Backend

* **Project:** SplitMate - Shared Expenses & Group Budget Tracker
* **Team:** Vladyslav Olefir, Daryna Nevska
* **Date of checkpoint:** 8 December 2026
* **Repository:** https://github.com/YGetch/splitmate

## 1. Database

* The SQLite schema (`database/schema.sql`, 6 tables) is created with `npm run db:init`. The script (`src/db/init.js`) also inserts demo data: 3 users, the group "FlatMates", 3 categories and 2 expenses with shares.
* The connection is in `src/db/index.js` (`better-sqlite3`, foreign keys enabled). All queries are parameterized.

![Tables in the database](../screenshots/01-tables.png)

*Figure 1. Tables created from the schema (`sqlite_sequence` is created automatically by SQLite).*

## 2. Authentication foundation

* Registration with server-side validation (name, email format, unique email, password length 8-72, confirmation). Passwords are stored only as bcrypt hashes.
* Login uses the same error message for an unknown email and a wrong password. The session ID is regenerated after login; logout destroys the session.
* Middleware: `requireLogin`, `loadMembership` (404 for an unknown group, 403 for a non-member) and `requireCreator` (creator-only actions).
* A CSRF token is already checked on every POST form.

![Registration form](../screenshots/02-register-form.png)

*Figure 2. Registration form.*

![Login form](../screenshots/03-login-form.png)

*Figure 3. Login form.*

![After login](../screenshots/04-after-login.png)

*Figure 4. After registration and login the user sees their own (still empty) list of groups.*

![Password hashes](../screenshots/05-password-hashes.png)

*Figure 5. Passwords are stored as bcrypt hashes, not as plain text. The three demo users share one hash because they share one demo password; every newly registered user gets their own salted hash.*

![403 page for a foreign group](../screenshots/06-forbidden-403.png)

*Figure 6. A user who is not a member of the group gets 403 Forbidden.*

## 3. First working CRUD flow: groups

* Create (Post/Redirect/Get; the creator is added as a member and default categories are created in one transaction), list, view, edit (creator only) and delete with a confirmation page (related records are removed by `ON DELETE CASCADE`).

![Create group form](../screenshots/07-group-create.png)

*Figure 7. Create group.*

![Demo group page](../screenshots/08-group-page-demo.png)

*Figure 8. Group page with members and expenses (demo data).*

![New group page](../screenshots/09-group-created.png)

*Figure 9. The newly created group; its creator is added as a member automatically.*

![Edit group form](../screenshots/10-group-edit.png)

*Figure 10. Edit group (creator only).*

![Delete confirmation](../screenshots/11-group-delete-confirm.png)

*Figure 11. Delete confirmation page.*

![Group list after deletion](../screenshots/12-group-deleted.png)

*Figure 12. After confirmation the group is removed.*

## 4. Expenses (started)

* Expenses can be added through a form with input validation (required fields, amount of at least 0.01, category and payer chosen from lists, at least one participant who shares the expense). The expense and its shares are stored together (Daryna).

![Expense form](../screenshots/13-expense-form.png)

*Figure 13. Add expense form.*

![Validation: name](../screenshots/14-expense-validation-name.png)

*Figure 14. Validation message for an empty expense name (browser message).*

![Validation: category](../screenshots/15-expense-validation-category.png)

*Figure 15. Validation message when no category is selected (browser message).*

![Validation: amount](../screenshots/16-expense-validation-amount.png)

*Figure 16. A negative amount is rejected (browser message).*

![New expenses in the table](../screenshots/17-expense-added.png)

*Figure 17. New expenses added through the form appear in the group table.*

## 5. Next steps (week 13)

* View, edit and delete expenses, receipt upload, categories, filters, balance ("who owes whom"), printable report, theme cookie, responsive layout following the wireframes.
