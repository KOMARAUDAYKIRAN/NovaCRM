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
