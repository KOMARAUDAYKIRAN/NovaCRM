# Development storage
See backend/Data.cs. Identity and Entries are initialized with EnsureCreated on a fresh database. The owner, kind and timestamp index supports listing. Existing schemas are never upgraded automatically. Back up valuable data before schema changes. Adopt migrations with a baseline before production. The Compose DB password applies on first initialization only.
