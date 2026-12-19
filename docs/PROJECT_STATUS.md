# PushkaraConnect — Project Status

## Project goal

Build a practical pilgrim assistance platform for Godavari Pushkaralu 2027 across Andhra Pradesh and Telangana.

## Current repository baseline

- [x] GitHub repository and npm workspaces
- [x] React + Vite public web application
- [x] Express API workspace
- [x] PostgreSQL locations schema and sample seed
- [x] Public location directory API, search and state filters
- [x] Location detail view with verification/source information
- [x] API health endpoint, query validation and API unit tests
- [x] API security headers, request-size limit and CORS allowlist
- [x] Admin API login with signed 8-hour bearer tokens and protected routes
- [x] Admin location CRUD API and web management screen
- [x] Facilities schema migration for accommodation, food, medical, toilets, parking, transport, help desks and other services
- [x] Admin facilities CRUD API and web management screen
- [x] Public verified-facilities directory with category and location filters
- [x] GitHub Actions CI for API tests and frontend production build

## Deployment and verification status

- The repository CI workflow has completed successfully on the latest observed run.
- The admin and facilities flows still require a smoke test against the user's configured PostgreSQL database.
- Apply `apps/api/db/schema.sql` first, then `apps/api/db/migrations/002_facilities.sql`.
- The public facilities endpoint intentionally returns only records whose verification status is `VERIFIED`.
- CI success does not prove that the production database is configured or that the deployed app is reachable.

## Important data and safety rules

- This is an independent project, not an official government service.
- Research-candidate places are not confirmation of officially designated bathing ghats.
- Do not publish unverified ghat, bathing, transport, crowd, emergency or facility information as official.
- Store source links and verification timestamps for public information.
- User-submitted crowd reports must be moderated before public display.
- Collect only the personal information needed for a clearly stated purpose.
- Do not expose database credentials, token-signing secrets or admin passwords in source control.

## Next milestones

1. Complete a real PostgreSQL smoke test for admin login, location CRUD and facility CRUD.
2. Add an interactive map only for records with reviewed coordinates; keep town reference points clearly distinct from confirmed ghats.
3. Add sourced announcements with an admin review/publish workflow.
4. Add crowd reports as untrusted submissions with moderation before public display.
5. Add verified emergency contacts and operational readiness checks.
6. Add deployment configuration, security review and production monitoring.
7. Plan and build the React Native Expo app.
