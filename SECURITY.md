# Development security
Use only synthetic data on localhost. Registration is open. Session keys may change when containers are recreated. The sign-in request limit is shared across users. Keep .env and real customer data out of commits. Do not expose this stack to the public internet.

Before hosting, configure TLS, persisted protected session keys, restricted registration, email verification, backups, least-privilege database access and production logging. Preserve the same-origin policy and X-Nova write header. Review access control whenever adding routes.

Report concerns privately to the maintainer. Do not include credentials or customer data in public issues.
