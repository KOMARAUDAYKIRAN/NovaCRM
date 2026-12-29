# Contributor backlog

Choose a task by experience level. Check assignment and status on GitHub, then follow the [onboarding guide](../CONTRIBUTING.md). These are planning milestones without deadlines. Inclusion does not promise event credit.

## Contributor foundations · Beginner

- [#7 Add accessible password visibility controls](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/7) — UI
- [#8 Write a Windows first-run troubleshooting guide](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/8) — Docs
- [#9 Move focus to the record editor and restore it on cancel](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/9) — Accessibility
- [#10 Make exported report filenames describe the selected period](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/10) — Reporting
- [#11 Show a character counter for activity notes](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/11) — Forms
- [#12 Add a clear-search control and useful empty results](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/12) — UX
- [#13 Cover rounding and range validation for opportunity values](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/13) — Testing
- [#14 Respect reduced motion and strengthen keyboard focus indicators](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/14) — Accessibility

## CRM usability · Intermediate

- [#15 Filter opportunities by stage and value range](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/15) — Sales
- [#16 Add a searchable account picker to the contact editor](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/16) — Contacts
- [#17 Add ticket priority and priority filtering](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/17) — Support
- [#18 Add a lead-stage distribution chart](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/18) — Analytics
- [#19 Preview CSV validation errors before import](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/19) — Data quality
- [#20 Add paginated activity history with a load-more control](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/20) — History
- [#21 Introduce English and Telugu navigation translations](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/21) — Localization
- [#22 Support keyboard and pointer movement of deal cards](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/22) — Pipeline

## Platform reliability · Advanced

- [#23 Baseline the existing PostgreSQL schema for versioned migrations](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/23) — Database
- [#24 Detect conflicting edits across browser sessions](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/24) — Reliability
- [#25 Preserve lead details at conversion for historical reporting](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/25) — Sales
- [#26 Add bounded pagination to the read-only Dataverse preview](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/26) — Dataverse
- [#27 Add expiring access grants for shared records](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/27) — Collaboration
- [#28 Build historical opportunity stage-duration reports](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/28) — Reporting
- [#29 Synchronize notification read state across devices](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/29) — Notifications
- [#30 Design a reversible duplicate-contact merge](https://github.com/KOMARAUDAYKIRAN/NovaCRM/issues/30) — Customer data

## Coordination

Discuss schema design in #23 before implementing #17, #24, #25 or #27–30. Agree on shared UI files before parallel edits. Use synthetic data for all examples. Commercial marketplace work is excluded.

## Maintainer setup

The difficulty prefixes are searchable even without custom labels. To create the three milestones and difficulty labels, use Python 3 and the GitHub CLI signed in with issue-management access. From the repository root:

```sh
python scripts/organize_issues.py
python scripts/organize_issues.py --apply
```

The first command previews the groups. The second targets KOMARAUDAYKIRAN/NovaCRM issues #7–30, keeps existing labels and stops on a conflicting milestone. No deadlines are set. Verify the results in the repository Milestones view.
