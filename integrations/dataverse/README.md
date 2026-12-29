# Read-only Dynamics 365 / Dataverse preview
Use an authorized non-production environment with fictional data. Register a Microsoft Entra confidential client and create the corresponding Dataverse application user with read-only access to the required tables. Only commercial *.dynamics.com environments are supported.

Set DV_URL to the environment origin, DV_CLIENT to the application ID, DV_TENANT to the directory ID, DV_SECRET to the secret value and DV_MEMBER to the intended NovaCRM user's exact ID from Team. Configure these privately in .env. Never commit secrets or paste them into issues. Recreate the app with docker compose up --build -d. Access requires a signed-in session matching DV_MEMBER. Leave settings blank to disable access.

In Dataverse choose Preview accounts, contacts or leads. The server requests an app-only OAuth token and makes one Web API v9.2 GET for up to 25 names and email addresses. Results are not persisted. There is no synchronization, pagination or writeback. A 404 means the member is not authorized. A 502 means configuration, authentication or the query failed. Remove DV_MEMBER and recreate the service to revoke access.

References: [Microsoft OAuth](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/authenticate-oauth) and [Web API selection](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/select-columns).
