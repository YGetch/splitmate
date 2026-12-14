cat << 'EOF' > docs/ai-usage.md
# AI Usage Declaration

During the development of SplitMate, generative AI tools (Claude, Gemini) were used as coding and documentation assistants under human review and verification:

- **Boilerplate & Routing Structure:** Assistance with Express.js route skeletons, EJS view templates, and middleware setup (`auth`, `csrf`, `theme`).
- **Database & Balance Logic:** Help refining the SQLite schema (`database/schema.sql`), foreign key constraints, and debt settlement algorithm (`src/services/settle.js`).
- **Testing & Documentation:** Assistance drafting unit tests (`tests/settle.test.js`), negative security test scenarios (`docs/checkpoints/week13-security-tests.md`), and checkpoint notes.

All generated code and queries were manually integrated, tested locally against SQLite, and verified by the team.
EOF