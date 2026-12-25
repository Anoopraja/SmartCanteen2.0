# SmartCanteen 🍴

Campus food, minus the queue. Students preorder food from their hostel; canteen staff prepare it, mark it ready, and verify the student's four-digit pickup code at the counter. This is a runnable full-stack local MVP, not a hosted or production-certified service.

## Quick setup (macOS / Linux / Windows)

Requirements: a working Node.js 22.13+ runtime (Node 24 recommended) and npm. No Docker, MongoDB server, third-party service, or payment credentials are required. All source is JavaScript/JSX.

```sh
cd SmartCanteen
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The Express API listens at http://127.0.0.1:4000. Vite proxies /api to Express so sessions work same-origin. SQLite creates `data/canteen.db` on the first startup and persists accounts, menu and orders after restart. The archive intentionally excludes the local database, node_modules and build output.

Optional: copy `.env.example` to `.env` before first startup to configure the staff account, DB path or HTTP origin. If changing the API port, update the Vite proxy as well. Never put server credentials in Vite variables. The default staff account is for local demo use only:

- Email: **vendor@smartcanteen.test**
- Password: **CanteenDemo123!**

Use **Sign in → Student sign up** to register the student. Open a separate browser profile or incognito window to sign in as staff. Staff and administrator accounts are seeded on first database startup; public signup always creates student accounts. Admin can create additional staff accounts from the dashboard. Changing VENDOR_PASSWORD in the environment after initialization does not edit existing credentials. For a clean demo use a fresh DB path rather than deleting an existing database.

**Local administrator login:** `admin@smartcanteen.test` / `AdminDemo123!` (development only). Configure ADMIN_EMAIL and a unique strong ADMIN_PASSWORD before the first hosted startup. A previously initialized account is not silently reset when the environment changes.

## Three roles

| Capability | Student | Canteen staff | Admin |
| --- | --- | --- | --- |
| Sign in / sign out / own profile and password | Yes | Yes | Yes |
| Place, track and cancel own eligible orders | Yes | No | No (admin manages all orders) |
| View and manage kitchen queue / pickup | No | Yes | Yes |
| Add/edit/toggle menu items | No | Yes | Yes |
| View student/staff accounts | No | No | Yes |
| Create staff, assign student/staff role, activate/deactivate accounts | No | No | Yes |

The backend enforces every role boundary: students cannot access vendor or admin routes, staff cannot access account management, and public signup cannot create an admin. Admin access covers all management functions. Administrator accounts are seeded and protected from accidental deactivation/promotion in the dashboard. Role changes and deactivation revoke existing sessions. Password changes invalidate other sessions.

Existing local v1.0 databases migrate automatically to the three-role schema while keeping user IDs, login sessions and order foreign keys. Back up the database before any production migration. In the hosted demo, real phone numbers are disabled and signup requires synthetic email domains.

## How to use

Student:
1. Browse available food, search/filter, add quantities to cart.
2. Sign up/sign in, submit an order and optional instructions. Prices are calculated by the API, not trusted from the browser.
3. Open My orders. Status refreshes every five seconds; when marked ready, the four-digit pickup code appears.
4. Go to the counter, pay there, show the pickup code, collect. An unaccepted order can be cancelled.

Canteen staff:
1. Sign in with the vendor account.
2. View queue and accept & prepare new orders. Decline an unaccepted order if needed.
3. Mark ready after cooking. This is when the student should head over.
4. Verify the code and confirm collected after actual payment/handover.
5. Use Manage menu to mark items unavailable/available, add food or edit its details.

Admin: sign in with the administrator account; use Order queue and Manage menu like canteen staff, plus Users & staff for account management. Use My profile (avatar) for name, phone where enabled, and password.

Order lifecycle: placed → preparing → ready → collected. Cancellation is supported before preparation by the student or during placed/preparing through the vendor API. The displayed prep time is an estimate, not a live guarantee. Checkout supports payment at pickup only; Razorpay/UPI and receipts for online funds are not implemented. Student updates use polling while the app is open; push/SMS notifications are not implemented.

## Architecture

```
React + Vite frontend  -->  Express /api  -->  SQLite (node:sqlite)
       student                   |              users / sessions
       vendor               auth + roles        menu / orders
                            validation          persistent storage
```

### Source structure

```
SmartCanteen/
├── backend/
│   ├── server.js                 # Node entry point
│   └── src/
│       ├── app.js                # Express composition
│       ├── config/               # runtime configuration
│       ├── database/             # SQLite connection, schema and seed
│       ├── models/               # SQL queries: user/session/menu/order
│       ├── controllers/          # request validation and business rules
│       ├── routes/               # auth, menu, orders, vendor
│       ├── middleware/           # authentication, roles, request protection
│       └── utils/                # hashing, cookies, common helpers
├── frontend/src/
│   ├── main.jsx                  # React entry
│   ├── App.jsx                   # app shell and session state
│   ├── api/client.js             # HTTP client
│   ├── pages/                    # student and vendor screens
│   ├── components/               # common, student and vendor UI
│   ├── styles/                   # base, hero, menu, cart, order, etc.
│   └── utils/                    # formatting and status labels
├── scripts/build-netlify.js      # build and same-origin API rewrite
├── render.yaml / netlify.toml    # hosting configuration
└── tests/                        # actual HTTP + browser integration
```

Request flow: Route → middleware → controller → model → SQLite. Model files hold parameterized SQL; controllers own pricing, roles and order state transitions. The database schema, existing data format and API contract are unchanged.

### API overview

| Method | Path | Access |
| --- | --- | --- |
| GET | /api/health | Public |
| GET | /api/menu | Public |
| POST | /api/auth/register, /api/auth/login | Public |
| GET | /api/auth/me | Signed in |
| POST | /api/auth/logout | Session |
| GET, POST | /api/orders | Student |
| POST | /api/orders/:id/cancel | Owning student |
| GET | /api/vendor/orders | Staff/Admin |
| PATCH | /api/vendor/orders/:id | Staff/Admin |
| POST | /api/vendor/menu | Staff/Admin |
| PUT | /api/vendor/menu/:id | Staff/Admin |
| GET, PATCH | /api/profile | Authenticated account |
| POST | /api/profile/password | Authenticated account |
| GET | /api/admin/users | Admin |
| POST | /api/admin/staff | Admin |
| PATCH | /api/admin/users/:id | Admin |
| PATCH | /api/vendor/menu/:id | Staff/Admin |

Example order body: `{"items":[{"id":"<menu-id>","qty":2}],"note":"Less spicy"}`. All mutations send JSON. Use the cookie session, not a token in local storage.

## Build and checks

```sh
npm test
npm run build
npm start
```

For a local built preview open http://127.0.0.1:4000. Express serves the generated frontend from the same origin. Optional browser test (after build, install Playwright separately): `npm install --no-save playwright`, `npx playwright install chromium`, then `node tests/browser.cjs`. If an installed Chromium binary is available, set CHROMIUM_PATH.

## Deployment and next steps

### Demo split deployment (Render + Netlify)

1. Create a Render **free Web Service** from this repository, using the root directory, build command `npm ci --omit=dev`, start command `npm start`, health check `/api/health`. Set `NODE_VERSION=24`, `NODE_ENV=production`, `HOST=0.0.0.0`, `DEMO_MODE=true`, a vendor email and a unique strong `VENDOR_PASSWORD`, plus `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` (at least 16 characters) in Render (never Git).
2. Create the Netlify site, set its public origin as Render `ALLOWED_ORIGINS`, and set Netlify `BACKEND_URL` to the Render HTTPS origin. Use `npm run build:netlify` with publish directory `frontend/dist` (configured in netlify.toml).
3. Netlify proxies `/api/*` before SPA fallback so the browser uses the front-end origin and HttpOnly cookies. Test actual cookie forwarding, login, reload, an order and logout before sharing. The demo banner warns of resets; backend demo registration rejects non-.test/.invalid email addresses.

Render free services can lose local files on restarts and sleep. This is only a demo, not a persistent ordering service. For real orders, use a permanent database and complete the security/operations checks below. [Render free limitation](https://render.com/docs/free) · [Netlify rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/).


This project is meant for learning/local canteen pilot with synthetic data. Before using it with real campus credentials or internet traffic, configure a unique staff password on a new dedicated database, HTTPS, the exact ALLOWED_ORIGINS, secure persistent storage/backups, review privacy policy, rate limits and session controls, staff account recovery, and test with the target hosting environment. NODE_ENV=production requires a configured non-demo staff password and enables Secure cookies; the browser must use HTTPS. Avoid exposing an unreviewed demo. SQLite requires a persistent disk; ephemeral or horizontally replicated hosts need a different storage strategy (e.g., PostgreSQL or MongoDB). SMS/push notifications, online payment, stock quantities and reporting can be added next.

Do not store real card data or payment secrets in this app.
