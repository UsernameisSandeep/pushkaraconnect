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
- [ ] Admin authentication and authorization (not present in the current GitHub baseline)
- [ ] Admin location CRUD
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

1. Implement admin authentication and role-protected location CRUD.
2. Add facilities, accommodation and transport data models with source and verification fields.
3. Build public directories and admin review workflows for those records.
4. Add verified map data, sourced announcements and moderated crowd reporting.
5. Add CI checks, deployment configuration, security review and production monitoring.
6. Plan and build the React Native Expo app.
