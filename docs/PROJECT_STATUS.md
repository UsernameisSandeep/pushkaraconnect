# PushkaraConnect — Project Status

## Project goal

Build a practical pilgrim assistance platform for Godavari Pushkaralu 2027 across Andhra Pradesh and Telangana.

## Current repository baseline

- [x] GitHub repository and npm workspaces
- [x] React + Vite web application
- [x] Express API workspace
- [x] PostgreSQL locations schema and sample seed
- [x] Public location directory API and frontend
- [x] API health endpoint
- [x] Query validation and API unit tests
- [x] Basic API security headers, request-size limit and CORS allowlist
- [x] Admin API login with signed 8-hour bearer tokens and protected routes
- [x] Admin location CRUD API (PostgreSQL-backed; create, read, update, delete)
- [x] Admin web login/dashboard UI with session-scoped token storage and location CRUD controls
- [ ] Facilities, accommodation and transport schema/API/UI
- [ ] Interactive map backed by verified geospatial records
- [ ] Verified announcements and moderated crowd reporting
- [ ] Automated CI, deployment and production monitoring
- [ ] React Native mobile app

## Important data and safety rules

- This is an independent project, not an official government service.
- Do not publish unverified ghat, bathing, transport, crowd or emergency information as official.
- Store source links and verification timestamps for public information.
- User-submitted crowd reports must be moderated before public display.
- Collect only the personal information needed for a clearly stated purpose.
- Do not expose database credentials, JWT secrets or admin passwords in source control.

## Next milestones

1. Build the admin web login/dashboard UI and connect it to the protected API.
2. Add integration tests for admin login and location CRUD.
3. Add facilities, accommodation and transport data models with source and verification fields.
4. Build public directories and admin review workflows for those records.
5. Add verified map data, sourced announcements and moderated crowd reporting.
6. Add CI checks, deployment configuration, security review and production monitoring.
7. Plan and build the React Native Expo app.
