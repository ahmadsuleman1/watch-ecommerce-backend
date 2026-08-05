# Watch E-commerce Backend — Phase 1

Express.js + Drizzle ORM + PostgreSQL backend for the luxury watch e-commerce SRS.

## Kya bana hai (Phase 1)

- Poora Drizzle schema — 22 tables, 5 groups (`src/db/schema/`)
- DB connection (`src/db/index.js`) + migration runner (`src/db/migrate.js`)
- Customer auth: register/login (bcrypt + JWT) — `src/controllers/auth.controller.js`
- Admin auth: separate login, role-based (`super_admin` / `manager`) — `src/controllers/adminAuth.controller.js`
- Login attempt logging (IP + device) on every attempt, success ya failed — `src/utils/logLoginAttempt.js`
- Zod validation middleware
- Rate limiting on auth routes
- Global error handler

## Setup

```bash
npm install
cp .env.example .env
# .env mein apna DATABASE_URL (Supabase/Postgres) aur JWT secrets daal do

npm run db:generate   # drizzle migration files generate karega schema se
npm run db:migrate    # migrations run karega DB pe
npm run dev            # nodemon se server start (default port 5000)
```

## Test karne ke liye

```
POST /api/v1/auth/register   { firstName, lastName, email, phone, password }
POST /api/v1/auth/login      { email, password }
POST /api/v1/admin/login     { email, password }
GET  /api/v1/admin/me        (Bearer admin token required)
GET  /health
```

## Folder structure

```
src/
  app.js              -> express app config
  server.js           -> entry point
  db/
    schema/           -> catalog.js, users.js, commerce.js, platform.js, fulfillment.js, index.js
    index.js           -> drizzle db instance
    migrate.js          -> migration runner
  controllers/         -> auth.controller.js, adminAuth.controller.js
  routes/               -> auth.routes.js, admin.routes.js, index.js
  middlewares/          -> auth, adminAuth, validate, rateLimiter, errorHandler
  utils/                -> hash.js, jwt.js, logLoginAttempt.js, validators/
```

## Phase 2 — Catalog & Cart (done)

Admin (all require `Authorization: Bearer <admin_token>`):
```
POST/GET/PUT/DELETE  /api/v1/admin/catalog/brands[/:id]
POST/GET/PUT/DELETE  /api/v1/admin/catalog/collections[/:id]
POST/GET/PUT/DELETE  /api/v1/admin/catalog/products[/:id]
POST/GET/PUT/DELETE  /api/v1/admin/catalog/variants[/:id]
POST                 /api/v1/admin/catalog/specifications        (upsert per variant)
GET                  /api/v1/admin/catalog/specifications/:variantId
POST                 /api/v1/admin/catalog/inventory-units        { variantId, serialNumbers: [...] }
GET                  /api/v1/admin/catalog/inventory-units/serial/:serialNumber
GET                  /api/v1/admin/catalog/inventory-units/variant/:variantId
```

Public storefront:
```
GET /api/v1/products?movement_type=automatic&dial_color=blue&case_size=41mm&price_min=..&price_max=..&brand=..&collection=..&sort=price_asc&page=1&limit=20
GET /api/v1/products/:slug
```

Customer (require `Authorization: Bearer <customer_token>`):
```
GET    /api/v1/cart
POST   /api/v1/cart/items          { variantId, quantity }
PUT    /api/v1/cart/items/:itemId  { quantity }
DELETE /api/v1/cart/items/:itemId

GET    /api/v1/wishlist
POST   /api/v1/wishlist/items      { variantId }
DELETE /api/v1/wishlist/items/:itemId
```

Cart add/update stock ke against validate hota hai (FR-02.2) — stock se zyada quantity request pe 400 error milega.

## Phase 3 — Orders & Payments (done)

Customer (require `Authorization: Bearer <customer_token>`):
```
POST /api/v1/addresses                 { label, street, city, country, postalCode, isDefault }
GET  /api/v1/addresses
PUT  /api/v1/addresses/:id
DELETE /api/v1/addresses/:id

POST /api/v1/orders/checkout           { addressId, paymentMethod: "jazzcash" | "easypaisa" }
GET  /api/v1/orders                    (order history)
GET  /api/v1/orders/:id

POST /api/v1/payments/:paymentId/initiate   (returns a redirect URL - gateway stub for now)

POST /api/v1/returns                   { orderItemId, reason }   (order must be "delivered")
GET  /api/v1/returns                   (my return requests)
```

Public (called by the payment gateway):
```
POST /api/v1/payments/webhook          { transactionId, status: "success" | "failed" }
```

Admin (require `Authorization: Bearer <admin_token>`):
```
GET /api/v1/admin/orders
GET /api/v1/admin/orders/:id
PUT /api/v1/admin/orders/:id/status         { status }

GET /api/v1/admin/orders/returns/all
PUT /api/v1/admin/orders/returns/:id/approve
PUT /api/v1/admin/orders/returns/:id/reject
PUT /api/v1/admin/orders/returns/:id/mark-returned    (restores stock + inventory unit status)
POST /api/v1/admin/orders/returns/:id/refund          { refundAmount }
```

**Checkout ka core logic** (`src/controllers/order.controller.js`) ek DB transaction mein chalta hai:
1. Cart items + stock re-validate (race-condition-safe: stock check dobara DB-level pe bhi hota hai `stockQuantity >= quantity` WHERE clause se)
2. Order + order_items create (price/subtotal purchase-time pe snapshot)
3. Shipping address permanently snapshot ho jata hai order record mein (FR-03.4)
4. `stockQuantity` atomically decrement
5. Available `inventory_units` (status `in_stock`) us variant ke liye `sold` mark ho jate hain, linked to order_item
6. Cart clear

**Payment gateway** abhi stub hai (`src/utils/paymentGateway.js`) — JazzCash/Easypaisa ki asli API keys milne pe sirf yeh ek file replace karni hai, baaki system ko farq nahi padega (FR-04.3).

## Marketing Pixels (FR-08)

Admin (require `Authorization: Bearer <admin_token>`):
```
POST   /api/v1/admin/pixels             { platform: "meta"|"tiktok"|"google_analytics", pixelId, isActive }
GET    /api/v1/admin/pixels
PUT    /api/v1/admin/pixels/:id
PATCH  /api/v1/admin/pixels/:id/toggle  (flip isActive without deleting config - FR-08.3)
DELETE /api/v1/admin/pixels/:id
```

Public (storefront calls this on page load to init tracking scripts):
```
GET /api/v1/tracking/pixels
```

## Next (Phase 4 remaining — Platform Services)

- Cron job engine (node-cron) — abandoned cart cleanup, low-stock checks
- Real email/SMS notification provider integration
- Admin user management + full admin panel API surface

Test kar lo checkout flow, phir Phase 4 (cron jobs, notifications, pixels) shuru karte hain.
