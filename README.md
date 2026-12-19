# PushkaraConnect

A community-focused pilgrim information platform in development for Godavari Pushkaralu 2027 across Andhra Pradesh and Telangana.

> PushkaraConnect is an independent project, not an official government service. Research-candidate locations are not confirmation of officially designated bathing ghats. Verify public information with the relevant authorities before relying on it.

## Project structure

- `apps/web` — React 19 + Vite frontend
- `apps/api` — Express 5 API with optional PostgreSQL via `pg`
- `apps/api/db` — database schema and sample seed SQL
- `docs` — project status and engineering notes

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL database (optional for sample-data development)

## Run locally

From the repository root:

```bash
npm install
```

For API + web together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:api
npm run dev:web
```

The web app is served by Vite (normally `http://localhost:5173`) and the API listens on `http://localhost:4000`.

## API configuration

Copy `apps/api/.env.example` to `apps/api/.env` and set values for your environment. Never commit `.env` files or paste database credentials into issues or chat.

- `DATABASE_URL` — PostgreSQL connection string. Leave unset to use the API's sample location records.
- `DATABASE_SSL` — set to `true` only when required by your database provider.
- `PORT` — API port (default `4000`).
- `WEB_ORIGIN` — allowed frontend origin(s), comma-separated (default `http://localhost:5173`).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — server-side admin login credentials; never commit real values.
- `ADMIN_TOKEN_SECRET` — random signing secret of at least 32 characters for 8-hour admin bearer tokens.

Apply `apps/api/db/schema.sql` to create the initial locations table, then apply `apps/api/db/migrations/002_facilities.sql` to create the facilities directory. The seed file is optional and safe to re-run because it uses `ON CONFLICT DO NOTHING`.

## API endpoints

- `GET /api/health` — API and database health
- `GET /api/locations` — location directory; optional `search` and `state` query parameters
- `GET /api/facilities` — public facilities directory; returns only records marked `VERIFIED`; optional `category` and `location_id` filters

The locations endpoint currently supports Andhra Pradesh and Telangana state filters. Invalid filters return HTTP 400. When PostgreSQL is configured, database failures are reported as server errors rather than silently falling back to sample data.

Admin web workspace: open `/admin` in the web app. It uses the configured admin login and keeps the bearer token in the browser session only. The UI supports listing, adding, editing and deleting location records. Admin API: `POST /api/admin/login` accepts the configured email and password and returns an 8-hour bearer token. Send it as `Authorization: Bearer <token>` to `GET/POST /api/admin/locations`, `PUT /api/admin/locations/:id`, and `DELETE /api/admin/locations/:id`. Admin writes require PostgreSQL; sample-data mode is read-only. Configure all three admin environment variables before using this API.

## Tests

Run API unit tests:

```bash
npm test --workspace=@pushkaraconnect/api
```

## Data quality and safety

- Keep source URLs and verification timestamps with public records.
- Never label a location, bathing access point, transport service, emergency contact or announcement as verified without a reliable source and review.
- Treat crowd reports as untrusted submissions and moderate them before public display.
- Collect only personal data needed for a stated purpose.
- Keep admin operations behind authentication and authorization; never expose admin credentials or bearer tokens in browser source or public logs.

See [Project Status](docs/PROJECT_STATUS.md) and [Repository Audit](docs/REPOSITORY_AUDIT.md).
