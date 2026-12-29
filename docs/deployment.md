# Single-host staging and production preparation

Use a separate staging host and a restored copy of fictional data. Back up PostgreSQL before upgrading. Validate a restore and keep the previous image and matching backup together. Startup performs additive schema changes, so run only one app instance during upgrade.

1. Set a unique DB_PASSWORD in an untracked .env restricted to the operator. Keep optional integration credentials blank until approved. Provision approved users in an isolated instance before enabling the overlay. The production overlay disables new registrations.
2. Keep PostgreSQL private. Configure a trusted reverse proxy on the same host with a valid HTTPS certificate and forward to 127.0.0.1:8080. Never publish the container port directly. Production uses secure session cookies.
3. Check configuration without printing secrets using `docker compose -f compose.yaml -f compose.production.yaml config --quiet`. Build and start with `docker compose -f compose.yaml -f compose.production.yaml up -d --build`.
4. Check /health for process status and /ready for DB connectivity. Verify anonymous access to /api/me is denied and registration returns 403 with a valid registration payload and X-Nova header. Sign in over HTTPS with two staging users and verify record isolation, profile links, workflows and exports.
5. To roll back, stop writes, restore the tested backup into a separate database and switch back to the matching image and database. Keep the current volume for investigation. Do not delete volumes.

Before public release, review shared global throttling, add verified onboarding and password recovery, separate schema migration privileges from runtime access, pin dependency versions, persist and protect Data Protection keys across replacements, and configure monitoring, incident response and backup retention. Containers currently invalidate sessions when replaced. The overlay is a staging baseline, not authorization to publish customer data.
