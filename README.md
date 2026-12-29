# NovaCRM

### Intelligent Relationships. Limitless Possibilities.

![License](https://img.shields.io/badge/License-MIT-green)
![CSharp](https://img.shields.io/badge/Language-C%23-purple)
![.NET](https://img.shields.io/badge/Backend-.NET-blue)
![React](https://img.shields.io/badge/Frontend-React-cyan)
![Status](https://img.shields.io/badge/Status-In%20Development-orange)
![Open Source](https://img.shields.io/badge/Open%20Source-Welcome-brightgreen)

## 🌟 About NovaCRM

NovaCRM is an open-source enterprise Customer
Relationship Management platform designed to
simplify customer management, sales operations,
customer support and business process automation.

Inspired by modern enterprise CRM concepts,
NovaCRM aims to combine .NET, React, PostgreSQL
and artificial intelligence into a scalable,
modular and developer-friendly platform.

## 🎯 Project Vision

To build an accessible, intelligent and
community-driven CRM ecosystem while empowering
developers to gain real-world experience in
enterprise software development.

## ✨ Planned Features

- Customer and Contact Management
- Account Management
- Lead and Opportunity Management
- Sales Pipeline Tracking
- Customer Support and Ticket Management
- Role-Based Access Control
- Custom Business Rules
- Automated Workflows
- AI-Powered Customer Insights
- Interactive Analytics Dashboard
- REST API Integration
- Optional Microsoft Dataverse Integration

## 🛠️ Proposed Technology Stack

### Frontend
- React.js
- TypeScript
- Tailwind CSS

### Backend
- ASP.NET Core Web API
- C#
- Entity Framework Core

### Database
- PostgreSQL

### Artificial Intelligence
- Semantic Kernel
- AI API Integration

### DevOps
- Docker
- GitHub Actions
- Azure

### Testing
- xUnit
- API Testing
- Frontend Unit Testing

## 📂 Repository Structure

```text
NovaCRM/
├── frontend/
├── backend/
├── database/
├── tests/
├── docs/
├── assets/
├── .github/
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
└── LICENSE
```



## 🤝 Open Source Contributions

Contributions from developers of all experience
levels are welcome.

Potential contribution areas:

- Frontend Development
- Backend Development
- Database Design
- Artificial Intelligence
- API Development
- UI/UX Design
- Software Testing
- Documentation
- DevOps
- Security

## Getting Started

This development build includes sign-in and private accounts, contacts, leads and opportunities. Use synthetic data only.

1. Install Docker Desktop with Compose. From the project root, copy `.env.example` to `.env` and set DB_PASSWORD to a random 32-character alphanumeric value.
2. Run `docker compose up --build -d` and check `docker compose logs app`.
3. Visit http://localhost:8080 and create an account. Open Leads, add a Qualified lead, and select Convert. Enter its INR value and check the open pipeline on Dashboard.
4. Run `python tests/smoke.py` with Python 3.10+ against a disposable development database. Stop with `docker compose down`. The database volume persists.

See [architecture and API](docs/architecture.md), [contributing](CONTRIBUTING.md) and [security](SECURITY.md). Advanced automation and Dataverse are planned.

## 🗺️ Roadmap

- [ ] Project Architecture
- [ ] Frontend Foundation
- [ ] Backend REST APIs
- [ ] Database Integration
- [ ] Authentication and Authorization
- [ ] Contact and Account Management
- [ ] Sales Management
- [ ] Workflow Automation
- [ ] AI Integration
- [ ] Testing and Documentation
- [ ] Cloud Deployment

## 🌍 Open Source Programs

NovaCRM is being prepared for participation in
Elite Coders Winter of Code 2027 (ECWoC'27).

## 👨‍💻 Founder & Project Admin

**Komara Uday Kiran**

- Former GSSoC Project Admin
- Microsoft Dynamics 365 CE Technical
- .NET and C# Development
- Open Source Enthusiast

## 📜 License

This project is licensed under the MIT License.

## ⭐ Support

If you find this project interesting, consider
starring the repository and contributing.

Let's build the future of intelligent CRM together!

---

NovaCRM is an independent open-source project.
It is not affiliated with or endorsed by
Microsoft or Accenture.

Phase 3 adds the sales pipeline board, contact links, CSV transfers, activity notes and Viewer access. Back up existing development data before starting the updated stack. See [workspace guide](docs/architecture.md#sales-workspace).

Phase 4 adds [Insights and team sharing](docs/architecture.md#insights-and-team-access) with optional AI assessments. Use Team to find your member ID and History to manage access.

Phase 5 adds Tickets, Reports and a [read-only Dynamics 365 preview](integrations/dataverse/README.md). See [work queue rules](docs/architecture.md#operations). Build the standalone review archive with python skills/package.py. Try the bundled CSV and compare the agent output with examples/expected.md before submitting to Agensi.

Phase 6 adds chart controls, themes, customer profiles, in-app notifications and editable [workflow rules](docs/architecture.md#workspace-controls). See the [deployment checklist](docs/deployment.md) before using the production overlay.
