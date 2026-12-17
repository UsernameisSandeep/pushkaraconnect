# Repository audit — initial GitHub baseline

## Scope

Reviewed every tracked file on the `main` branch at the time `ai-development` was created. The repository contains a small React/Vite frontend, an Express API, a locations-only SQL schema and seed, workspace manifests, and project notes.

## What exists

- React 19 + Vite public landing page and location directory.
- Express 5 API with PostgreSQL connection pooling when `DATABASE_URL` is configured.
- A locations table with source URL and verification timestamp fields.
- Sample location records marked `RESEARCH_CANDIDATE`.
- Environment example and a root `.gitignore` that excludes dotenv files while allowing `.env.example`.

## Gaps confirmed in the original GitHub baseline (before the admin API batch)

- The original baseline had no admin login/dashboard or admin API. The current development branch now adds protected admin API routes; the web admin interface remains outstanding.
- No facilities, accommodation or transport tables/routes are present in the tracked files.
- No test suite or CI workflow was present before this branch.
- No mobile app workspace or deployment configuration is present.
- The frontend is a public directory and landing page; it does not provide a map or management console in this baseline.

These observations describe the GitHub branch inspected; they do not establish whether uncommitted files exist on a developer's computer.

## First grouped implementation

- Added reusable validation for the location search and state query parameters.
- Added unit tests for empty, valid, invalid, repeated and oversized filter values.
- Added an API test script using Node's built-in test runner.
- Added baseline security response headers, JSON body size limit, explicit CORS origin allowlist, bounded PostgreSQL pool settings and graceful shutdown.
- Made database health failure return HTTP 503 and a degraded health status.
- Kept the existing public endpoint and sample-data behavior when no database is configured.

## Follow-up implementation on ai-development

- Added server-configured admin credentials and signed, expiring bearer tokens.
- Added authenticated PostgreSQL-backed location list/create/update/delete endpoints.
- Added token issue/expiry/tamper tests and documented environment configuration.
- Added the responsive `/admin` web workspace with login, session-scoped bearer token storage, and location list/create/edit/delete controls.
- End-to-end CRUD tests and an actual browser/database smoke test remain outstanding.

## Verification limitation

GitHub file operations can inspect and commit source, but they do not execute the application in the user's local environment. Run the commands in the README and report any failing output before deployment. No production readiness or successful runtime test is claimed by this audit.

## Follow-up security work

Before deployment, rotate any database password or signing secret that may previously have been exposed, keep real values only in local/deployment environment variables, and keep the admin credentials and signing secret in local/deployment environment variables. Admin endpoints are protected by signed bearer tokens; review and test the implementation before production use.
