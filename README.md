# NovaCRM

[Try the sales pipeline demo](https://komaraudaykiran.github.io/NovaCRM/)

This standalone browser example uses fictional data and resets on refresh. Run the full project locally for the API, database and optional Dataverse integration.

NovaCRM helps small teams manage customers, sales opportunities and support tickets in one workspace. It is an MIT-licensed development project maintained by **Komara Uday Kiran**.

[Contributor guide](CONTRIBUTING.md) · [Find a task](docs/contributor-backlog.md) · [Architecture and API](docs/architecture.md) · [Security](SECURITY.md)

## What works today

| Area | Available in the development build |
| --- | --- |
| Customer records | Accounts, contacts, linked profiles, activity notes and record history |
| Sales | Lead qualification, conversion, opportunity board, win rate and INR pipeline charts |
| Support | Ticket stages, configurable review deadlines, in-app notifications and CSV reports |
| Collaboration | Private workspaces, Viewer and Editor permissions, record sharing with optional comments |
| Data quality | CSV import and export, email duplicate flags and explainable priority scores |
| Interface | Responsive navigation, light and dark themes and keyboard-operated stage selectors |

Optional integrations are disabled until configured. The [Dataverse preview](integrations/dataverse/README.md) reads up to 25 records for one authorized member. AI advice requires a configured model endpoint and confirmation. All standard contributor tasks can use synthetic data without paid services. The [deployment checklist](docs/deployment.md) describes staging preparation. Production readiness and live provider validation remain open.

## Run locally

Install Git, Docker with Compose v2, and Python 3.10+ for tests. Fork the project if you plan to contribute. Clone your fork and open the repository root.

1. Copy `.env.example` to `.env`. Set `DB_PASSWORD` to a random 32-character alphanumeric value. Leave integrations blank and keep this file private.
2. Run `docker compose up --build -d`. Check `docker compose logs app` if startup takes longer than expected.
3. Open [NovaCRM](http://localhost:8080) and create a fictional account. In Leads, add a Qualified lead and convert it. Verify the new opportunity appears on the dashboard.
4. Stop with `docker compose down`. The database volume persists. Back up existing data before upgrading.

Use synthetic data only. See the [contributor guide](CONTRIBUTING.md#verification) for smoke and browser checks.

## Project map

| Path | Purpose |
| --- | --- |
| [frontend/src](frontend/src) | React, TypeScript, Vite and CSS |
| [backend](backend) | ASP.NET Core 10, C#, Identity, EF Core and PostgreSQL |
| [database](database) | Schema and upgrade notes |
| [tests](tests) | API, browser, connector and upgrade checks |
| [.github/workflows](.github/workflows) | Continuous integration |

## Contributor roadmap

| Milestone | Upcoming contributions |
| --- | --- |
| Contributor foundations | Setup documentation, accessibility, validation tests and form usability |
| CRM usability | Filtered sales views, multilingual navigation, ticket priority and history pagination |
| Platform reliability | Schema migrations, conflict handling, reversible contact merges and expiring shares |

These features are reserved for contributors. Start with the [issue index](docs/contributor-backlog.md) and check the live issue for availability. The maintainer coordinates scope, reviews designs and helps contributors test their changes.

## ECWoC 2027

NovaCRM is preparing for Elite Coders Winter of Code 2027. Project acceptance and the eligible contribution window require organizer confirmation. Existing code is the baseline. For event credit, wait for confirmed dates and assignment before starting. See the [event rules](https://ecwoc.devpost.com/rules).

Commercial Agensi work, marketplace submissions and paid integrations are outside this contribution track pending organizer guidance. No marketplace account is needed.

## License and independence

[MIT](LICENSE). NovaCRM is independent and is not affiliated with or endorsed by Microsoft or Accenture.
