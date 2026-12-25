# Verification
Tested in Linux cloud environment on Node v24.24.0, npm 11.21.3. Your Mac has not been tested directly.

- PASS: npm install and Vite production build (255.86 kB JavaScript / 78.15 kB gzip; 18.56 kB CSS / 5.06 kB gzip).
- PASS: real HTTP + disposable SQLite integration test, including public menu, registration, session cookie, role restrictions, cross-user order isolation, server-side price calculation, invalid inputs, origin rejection, valid/invalid transitions, availability, pickup code validation, cancellation, logout and persistence after reopening the database.
- PASS: Chromium browser smoke test with real built frontend and Express backend (no mocked API), separate mobile student and desktop staff sessions. Mobile viewport 390×844 had no horizontal overflow; registration, cart, placement, refresh, vendor acceptance, ready, pickup code, collection, menu availability and logout passed with no page errors.
- The tests use test-only accounts and disposable DBs. No deployment, online payment or real campus users were tested.
- PASS: ZIP integrity, fresh extraction, npm ci, npm test and npm run build. In the fresh copy, npm run dev started both services; Vite served the HTML and proxied /api/health, registration and cookie-authenticated /api/auth/me successfully.

## MVC refactor and split-host configuration
- PASS: existing HTTP integration suite against the reorganized controllers/models/routes, including original database persistence scenarios.
- PASS: hosted demo mode rejects real email domains and accepts synthetic .test identities.
- PASS: Vite build and actual Chromium student/vendor workflow after splitting React components and CSS; no page errors or mobile overflow.
- PASS: build:netlify with a synthetic HTTPS origin created the ordered /api proxy and SPA rewrite. Actual Netlify/Render deployment and forwarding are not yet verified.

## Three-role access and profiles
- PASS: all four HTTP/migration tests, including role escalation rejection, student ownership, profile/password change, session invalidation, admin-only staff/account management, staff restriction, menu updates, and admin order fulfillment.
- PASS: legacy two-role SQLite migration preserved user, order and session IDs and passed foreign key validation.
- PASS: Chromium student, canteen staff and administrator sessions: profile update, original order workflow, admin user management, staff creation, menu editing, and mobile viewport checks.
