# Security tests (week 13)

Run against the application on `http://localhost:3000` with the demo data (`npm run db:init`). Demo password: `Demo1234!`.

| ID | Threat | How to test | Expected result | Result |
|---|---|---|---|---|
| S1 | CSRF | In Git Bash: `curl -i -X POST http://localhost:3000/login -d "email=alex@example.com&password=Demo1234!"` (no token) | 403, "Invalid or missing CSRF token." | PASS (403 Forbidden) |
| S2 | SQL injection (login) | Log in with email `' OR '1'='1' --` and any password | "Invalid email or password.", no session is created | PASS (login rejected) |
| S3 | SQL injection (stored text) | Create a group titled `x'); DROP TABLE users;--` and list the tables again | The title is stored as plain text, all 6 tables still exist | PASS (stored as plain text) |
| S4 | XSS | Create a group titled `<script>alert(1)</script>` | The text is shown literally, no alert box appears | PASS (escaped in HTML) |
| S5 | Access to a foreign group | Log in as a user who is not in the group and open `/groups/1` | 403 "You are not a member of this group." | PASS (403 Forbidden) |
| S6 | Role check | Log in as `maria@example.com` (member) and open `/groups/1/edit` and `/groups/1/members` | 403 "Only the group creator can do this." | PASS (403 Forbidden) |
| S7 | Login required | Log out and open `/groups` | Redirect to `/login` | PASS (redirected to /login) |
| S8 | Session fixation / cookie flags | In the browser developer tools (Application > Cookies) compare `connect.sid` before and after login | The value changes after login; the cookie is HttpOnly | PASS (ID regenerated, HttpOnly) |
| S9 | Password storage | Register a new user and list the users (`node -e` command from week 12) | The password is stored as a bcrypt hash (`$2b$12$...`); a password shorter than 8 characters is rejected | PASS (bcrypt hash, min 8 chars) |
| S10 | Preference cookie | In the developer tools set the `theme` cookie to `evil` and reload | The page falls back to "Auto"; the cookie is HttpOnly and SameSite=Lax | PASS (fallback to Auto, HttpOnly, SameSite=Lax) |
