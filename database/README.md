# Development storage
See backend/Data.cs. Identity and Entries are initialized with EnsureCreated on a fresh database. The owner, kind and timestamp index supports listing. Existing schemas are never upgraded automatically. Back up valuable data before schema changes. Adopt migrations with a baseline before production. The Compose DB password applies on first initialization only.

The Phase 3 startup upgrade in Workspace.Initialize adds the contact reference, history table, indexes and audit trigger to existing Phase 2 databases. Stop older app instances before upgrading. Back up first. Do not run the CI upgrade fixture against your development database.
