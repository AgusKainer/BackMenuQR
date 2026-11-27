# Bocado API

The API stores orders and delivery history in PostgreSQL. Staff routes require an
authenticated owner or employee account; the only public order route is used by
the checkout.

## Local setup

1. Create a PostgreSQL database named `bocado`.
2. Copy `.env.example` to `.env` and set either `DATABASE_URL` (for hosted
   PostgreSQL, SSL enabled) or `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`.
   Also set a random `JWT_SECRET` (at least 32 characters) and the initial
   owner's email and password.
   The initial password must contain at least 12 characters. Do not commit `.env`
   or send passwords in chat.
3. Run `npm start` from `BackMenuQR`. On first startup, the API creates its tables and
   the initial owner. It does not replace the owner's password on later starts.
4. Run `npm run dev` from `MenuQR`. Vite forwards `/api` requests to port 4000.
5. Open `/admin` in the frontend and sign in as the initial owner. The owner can
   create employee accounts from the admin panel.

## Railway frontend connection

Set `VITE_API_URL` in the frontend service to the backend's public URL, without
a trailing slash or `/api` (for example, `https://tu-backend.up.railway.app`).
Vite embeds this value during the frontend build, so redeploy the frontend after
changing it. The frontend sends session cookies to the API.

Set `FRONTEND_ORIGINS` in the backend service to the frontend's exact public
origin (for example, `https://tu-frontend.up.railway.app`). If there are multiple
frontend origins, separate them with commas.

The checkout's alias and QR are still demonstrations. Submitting a simulated
payment creates a pending order; it does not verify or process a real payment.
Do not use the payment simulation as proof of payment in production.

## API

- `GET /api/menu`: public menu.
- `POST /api/orders`: creates a pending order; prices and ingredient changes are
  recalculated from the server catalog.
- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`: staff
  session endpoints. Session tokens use HTTP-only cookies, with a separate
  session selector per browser tab so an employee login does not replace the
  owner's session in another tab.
- `GET /api/orders?status=pending`: pending orders, owner/employee only.
- `GET /api/orders?status=delivered`: delivered orders, owner only.
- `POST /api/orders/:id/deliver`: records delivery, owner/employee only.
- `GET /api/sales`: delivered orders and ingredient history, owner only.
- `POST /api/auth/employees`: creates an employee account, owner only.
- `GET /api/auth/employees`, `PATCH /api/auth/employees/:id`, and
  `DELETE /api/auth/employees/:id`: manage employee accounts, owner only.
  Deleting an employee deactivates the account and preserves the sales history.
- `POST /api/menu/products`, `PATCH /api/menu/products/:id`, and
  `DELETE /api/menu/products/:id`: manage menu items, owner only. Removing an
  item hides it from the public menu without changing past order details.
- `GET /api/sales?date=YYYY-MM-DD`: returns the full sales register plus daily
  counters for the requested Argentina calendar date.
- `POST /api/sales/reset`: resets today's dashboard counters only. It does not
  delete, change, or hide orders or sales from the register.

Run `npm test` from `back` for catalog and order validation tests.
