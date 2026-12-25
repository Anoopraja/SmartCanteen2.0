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

Use **Sign in → Student sign up** to register the student. Open a separate browser profile or incognito window to sign in as staff. Staff access is seeded on first database startup; public signup always creates student accounts. Changing VENDOR_PASSWORD in the environment after initialization does not edit existing credentials. For a clean demo use a fresh DB path rather than deleting an existing database.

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
5. Use Manage menu to mark items unavailable/available or add new food.

Order lifecycle: placed → preparing → ready → collected. Cancellation is supported before preparation by the student or during placed/preparing through the vendor API. The displayed prep time is an estimate, not a live guarantee. Checkout supports payment at pickup only; Razorpay/UPI and receipts for online funds are not implemented. Student updates use polling while the app is open; push/SMS notifications are not implemented.

## Architecture

```
React + Vite frontend  -->  Express /api  -->  SQLite (node:sqlite)
       student                   |              users / sessions
       vendor               auth + roles        menu / orders
                            validation          persistent storage
```

- `frontend/src/main.jsx`: student menu, cart, authentication, order tracker, vendor dashboard and menu controls.
- `frontend/src/style.css`: responsive campus theme, no external assets required.
- `backend/server.js`: API, SQL schema, authorization, data verification and seed menu.
- `tests/api.test.js`: real HTTP integration test with disposable SQLite, no fake API.
- `tests/browser.cjs`: optional browser flow smoke test against the built application (Playwright needed).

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
| GET | /api/vendor/orders | Staff |
| PATCH | /api/vendor/orders/:id | Staff |
| POST | /api/vendor/menu | Staff |
| PATCH | /api/vendor/menu/:id | Staff |

Example order body: `{"items":[{"id":"<menu-id>","qty":2}],"note":"Less spicy"}`. All mutations send JSON. Use the cookie session, not a token in local storage.

## Build and checks

```sh
npm test
npm run build
npm start
```

For a local built preview open http://127.0.0.1:4000. Express serves the generated frontend from the same origin. Optional browser test (after build, install Playwright separately): `npm install --no-save playwright`, `npx playwright install chromium`, then `node tests/browser.cjs`. If an installed Chromium binary is available, set CHROMIUM_PATH.

## Deployment and next steps

This project is meant for learning/local canteen pilot with synthetic data. Before using it with real campus credentials or internet traffic, configure a unique staff password on a new dedicated database, HTTPS, the exact ALLOWED_ORIGINS, secure persistent storage/backups, review privacy policy, rate limits and session controls, staff account recovery, and test with the target hosting environment. NODE_ENV=production requires a configured non-demo staff password and enables Secure cookies; the browser must use HTTPS. Avoid exposing an unreviewed demo. SQLite requires a persistent disk; ephemeral or horizontally replicated hosts need a different storage strategy (e.g., PostgreSQL or MongoDB). SMS/push notifications, online payment, separate super-admin, item editing, stock quantities and reporting can be added next.

Do not store real card data or payment secrets in this app.
