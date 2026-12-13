# Souk Starter

A clean, multilingual store starter built with Next.js, TypeScript, PostgreSQL, and Prisma. The database starts empty; there is no seed script and no sample catalog data.

## Requirements

- Node.js 20.9 or later
- PostgreSQL 14 or later

## Run locally (Windows PowerShell)

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL database.
2. Install dependencies and generate the Prisma client:

   ```powershell
   npm install
   npm run db:generate
   ```

3. Create the empty schema in PostgreSQL:

   ```powershell
   npm run db:push
   ```

4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open `http://localhost:3000`. The first visit shows the setup wizard. Creating the store and owner account also signs you in to the admin panel.

The setup wizard stores the shop name, optional logo URL, default language, currency, and a bcrypt-hashed owner password. It can only be completed once. Supported storefront routes are `/ar`, `/en`, and `/fr`.

## Included

- First-run setup, clean database, and a responsive storefront with guided empty states.
- Arabic, English, and French routes, localized product names, and RTL/LTR direction.
- Admin sign-in with hashed, database-backed sessions; create, edit, hide, and delete products; and category management.
- Product detail pages, related products from the same category, search, and a local browser cart.
- Customer registration/sign-in, saved shipping addresses, order history, and order detail pages.
- Account-required checkout with cash on delivery, Paymob Unified Checkout, and Stripe Checkout. Online gateways appear when configured; the server recalculates totals and snapshots product names/prices.
- Checkout quotes and orders include destination-based shipping rates, coupon discounts, configured tax, and a single verified total for both payment providers.
- Atomic stock deduction when placing an order, low-stock alerts, and stock/coupon restoration on eligible cancellation or failed online payment.
- Admin shipping-carrier/rate and coupon management, shipment tracking numbers, customer tracking links, internal order notes, status history, and audit events.
- Owner-controlled settings for store name/contact, currency, tax, shipping defaults, COD, and shipping/return policies.
- Delivered-order return requests, item quantity validation, admin approval/rejection, and stock restoration when returned items are received.
- Basic role-based admin permissions, login/setup rate limiting, and an activity-log screen.
- Admin order status management and dashboard metrics for orders, delivered revenue, best sellers, and low stock.
- Same-origin checks on the setup, sign-in, catalog, and order mutation endpoints.

After changing the Prisma schema, regenerate the client and apply the schema:

```powershell
npm run db:generate
npm run db:push
```

The order lifecycle is `PENDING → PROCESSING → SHIPPED → DELIVERED`; eligible COD orders can be cancelled. Stock is reserved when an order is placed and returned on eligible COD cancellation or failed online payment. COD orders are marked paid on delivery. Online orders with unresolved payment/refunds cannot be cancelled from the admin panel.

Configured shipping zones and rates are supported, but direct carrier APIs are not integrated. Return requests and restocking are supported, but payment refunds are manual. Email delivery, staff account management, report exports, review moderation, 2FA, password recovery, automated backups, and the advanced ideas from the feature brief are not implemented yet.

## Payment setup

Copy the payment settings from `.env.example` into `.env` and set `APP_URL` to the public HTTPS origin of the store. Keep all secret keys server-side.

- Stripe: set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Add a Stripe webhook endpoint at `https://your-store.example/api/payments/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`.
- Paymob: set the Secret Key, Public Key, HMAC Secret, and one or more comma-separated Integration IDs. Configure the Paymob processed transaction callback to `https://your-store.example/api/payments/paymob/webhook`. `PAYMOB_BASE_URL` defaults to the Egypt Accept endpoint; use the regional Paymob base URL for another account region.

After adding credentials, run `npm run db:generate` and `npm run db:push` to apply the current schema. Only configured providers are offered at checkout. Payment status is updated from signed provider callbacks; browser redirects only return customers to their order page.
## Security notes

- Use HTTPS in production; session cookies are marked `Secure` automatically in production.
- Keep `.env` private and use a strong unique database password.
- Login, registration, and setup endpoints have database-backed rate limits. Configure a trusted reverse proxy so forwarded client-IP headers cannot be spoofed.
- 2FA, password recovery, automated backups, payment refunds, and carrier API integrations are not included; complete these before production use where required.
