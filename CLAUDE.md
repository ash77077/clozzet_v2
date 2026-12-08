# Clozzet v2 — Working Rules

## Working rules

Every task in this project must follow these rules without exception.

### Stack
- **Frontend:** Angular 20 standalone components + signals, PrimeNG 20, Tailwind 3, ngx-translate. Follow the existing patterns of the module you touch.
- **Backend:** NestJS + Mongoose (MongoDB).

### Translations
No hard-coded user-facing text. Every new string must be added to **both** `src/assets/i18n/en.json` and `src/assets/i18n/am.json` in the same change.

### File editing
Never create or edit files with PowerShell (`Set-Content`, `Out-File`, `echo >`). It corrupts Armenian text. Use the editor tools (Read / Edit / Write) and keep all files UTF-8 without BOM.

### Business rules
Business rules are enforced in the backend. The frontend may repeat them only for UX feedback.

### Data changes (scripts, migrations, backfills)
1. Take a backup first.
2. Run a dry run that writes nothing and prints a report.
3. **Stop and wait for explicit approval before writing any data.**
4. One-time scripts live in `clozzet-backend/scripts/` — never as API endpoints.

### Scope
Keep each change scoped to the task. Do not refactor unrelated code.

### End-of-task checklist
At the end of every task provide:
1. A list of every changed file.
2. Short manual test steps to verify the change works correctly.
