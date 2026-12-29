# Architecture
The browser loads the React / TypeScript bundle from ASP.NET Core. A same-origin session cookie identifies the user. Records.Map scopes all four resource groups to the signed-in user before querying PostgreSQL via EF Core. User and record tables share a database. No external data providers run.

## API
POST JSON to /api/register and /api/login with email and password. Include X-Nova: 1 for every write. GET /api/me returns the session email. POST /api/logout clears the session.

Use /api/accounts, /api/contacts, /api/leads or /api/opportunities. GET accepts q and page (1-based, 25 rows), returning total and items. POST returns 201. Append /{id} for GET, PUT (full replacement) or DELETE. Missing and other users' IDs return 404.

Example lead
```json
{"name":"Casey","company":"Example","email":"casey@example.org","stage":"New","amount":0}
```
Leads move through New, Contacted, Qualified or Lost. Opportunities allow Open, Proposal, Won or Lost with value in INR. Company is free text. No team sharing or linked account relationships yet.

## Next milestones
1. Lock dependencies, add versioned migrations, account foreign keys, audit events and role policies.
2. Add activity history and browser tests.
3. Pilot CSV import with preview and explicit confirmation. Evaluate optional connectors separately.

## Sales overview
GET /api/dashboard/summary returns counts and INR totals grouped by kind and stage for the current user, across all pages. Open pipeline includes Open and Proposal only. Won revenue is the sum of won opportunity values, not a payment ledger. Reopen the dashboard to refresh.

POST /api/leads/{id}/convert with {"amount":1250.50} moves a Qualified lead into Open opportunities, retaining the same ID, name, email and company. The original lead is no longer listed. No historical snapshot or undo is provided. Validation errors return 400, unqualified leads 409, and missing, previously converted or inaccessible leads 404. The change is one conditional database update. No schema changes are required.

## Sales workspace
Set CRM_VIEWERS in .env to comma-separated login emails, then recreate the app container. These accounts may read and export only their own records. Others are Editors of their own data. This is a local development restriction, not shared team membership. Open registration allows separate accounts. No user can grant themselves access to another user's records.

Contacts accept an optional accountId belonging to the same user. Unlink contacts before deleting their account. The Pipeline view groups all opportunities and uses stage selectors. Reopen to pick up concurrent changes.

GET /api/history optionally accepts recordId and returns the latest 100 user events. POST /api/history/{id} accepts a text note up to 500 characters. Database triggers record creates, conversions, edits and deletes from this upgrade onward. Names and notes persist after deletion. This log is not tamper-proof. Use fictional data.

Export downloads all filtered pages. Import expects a UTF-8 CSV with name and optional email, company, stage, amount and accountId columns. Include a valid stage for leads and opportunities. Linked IDs must exist in your account. Imports create new records including duplicates, up to 500 rows per batch. The browser limits files to 1 MB. POST /api/{kind}/import accepts a JSON array and commits the batch together. Formula-like values may be prefixed on export.

## Insights and team access
Insights ranks active leads by stage (10 New, 35 Contacted, 60 Qualified), email presence (20), company (10) and edits in the last seven days (10). Stale means at least 14 days without a record edit. Notes do not reset this clock. Duplicate flags use nonblank email equality ignoring case and outer spaces. Shared records are excluded. Win rate divides won deals by won plus lost.

For optional AI advice configure CRM_AI_URL as a trusted HTTPS chat completions endpoint, CRM_AI_MODEL and optionally CRM_AI_KEY in .env. Recreate the app container. Open a record's History and select Get AI assessment. After confirmation the backend sends only type, stage, presence flags and edit age. Responses are advisory plain text. No mail, edits or automatic requests. Provider charges may apply. Never commit keys. Test with fictional records.

To share, verify the recipient's Team member ID with them directly. In History select Share record and enter that ID. Read access includes current and future record fields, including email and opportunity amount, but excludes private notes and linked account details. Optional comments are visible to the owner. Viewers may only read. Access can be revoked in the same panel. Deletion and conversion clear grants. Previously viewed data cannot be recalled. Server access changes take effect on subsequent requests.

For a standalone agent exercise, use skills/lead-priorities with its fictional CSV and compare the output against examples/expected.md. No marketplace submission or paid tools are required.

## Operations
Tickets use name as subject, company and email for customer details, and private History notes for conversations. Stages are New, In progress, Waiting and Resolved. Use Reports for an automatically computed queue. Ticket review is due 4, 24 or 72 hours after the latest record edit for the first three stages respectively. Qualified leads are due after 24 hours and proposals after 48 hours. Resolving or leaving a tracked stage removes the item. Notes do not reset deadlines. Refresh by reopening Reports. No background jobs or messages run.

The period selector filters the summary and CSV by latest record update in rolling UTC days. Counts reflect current stages, not historical transitions. The queue always shows all pending items. INR totals apply to opportunities only.

## Workspace controls
Use Workflows to pause or resume a stage and set 1–8760 hours from the latest edit. Editors can update their own five defaults. Changes apply to existing open items on the next queue calculation. There are no background sends. Notifications refresh on navigation, opening and every minute while signed in. Read markers are per member in the current browser and reset for changed deadlines or overdue status. Theme preference is browser-wide.

The Profile action on contacts and accounts shows the owner's linked records and activity timeline. Chart bars show proportions of all opportunities in Deals or Value mode. Select a stage to see both totals.
