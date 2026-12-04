# FarmWise Deployment Guide

**Scope:** Production deployment architecture for the FarmWise full-stack platform (Spring Boot 4.2.0 / Java 21 backend + React 19 / TypeScript / Vite 8 frontend + PostgreSQL/Neon database + S3/R2 object storage).  
**Geographic Launch Focus:** Telangana, India (`INR ₹` default), extensible pan-India and internationally.

---

## 1. Architecture Overview

| Layer | Technology | Hosting Target | Config Source |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | React 19, Vite 8, Tailwind v4, React Query | Netlify (`base = "frontend"`, `publish = "dist"`) or Nginx container | [`netlify.toml`](netlify.toml) |
| **Backend API** | Spring Boot 4.2.0, Java 21, Spring Security 6/7, Flyway | Render Web Service (Docker) or Docker Compose | [`render.yaml`](render.yaml), [`backend-spring/Dockerfile`](backend-spring/Dockerfile) |
| **Database** | PostgreSQL 16+ (Neon serverless Postgres or managed RDS/Postgres) | Neon / Managed PostgreSQL | [`application.yml`](backend-spring/src/main/resources/application.yml), [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml) |
| **Media & Documents** | S3-compatible bucket (Cloudflare R2 / AWS S3 / Neon Object Storage) | External S3 endpoint via `STORAGE_PROVIDER=s3` | [`.env.example`](.env.example) |

---

## 2. Database Setup (Neon PostgreSQL + Flyway V1–V12)

1. Provision a PostgreSQL 16+ database (e.g., Neon branch for `prod`).
2. Configure JDBC credentials with SSL enabled in production:
   ```env
   SPRING_DATASOURCE_URL=jdbc:postgresql://<host>/<db>?sslmode=require
   SPRING_DATASOURCE_USERNAME=<db_user>
   SPRING_DATASOURCE_PASSWORD=<db_password>
   DB_POOL_MAX_SIZE=20
   DB_POOL_MIN_IDLE=5
   ```
3. **Schema Management:** Hibernate `ddl-auto` is locked to `validate` in [`application.yml`](backend-spring/src/main/resources/application.yml). All schema changes run deterministically via Flyway (`classpath:db/migration`, `V1` through `V12`):
   - `V1__init_foundation.sql` – Extensions & core schema baseline
   - `V2__auth_and_user_management.sql` – Users, roles, refresh tokens, password reset/email verification tokens, sessions, login history
   - `V3__farms_crops_cultivation_soil.sql` – Farms, crops, cultivation activities, tasks, observations, soil records, nutrient knowledge base
   - `V4__inventory_finance_weather_assistant.sql` – Inventory items/transactions, expenses/income, weather logs, AI assistant conversations
   - `V5__marketplace_orders_produce_market_prices.sql` – Product categories, products, carts, orders, produce listings, market prices
   - `V6__experts_notifications_admin_reference.sql` – Expert profiles, appointments, consultations, notifications, admin settings, contact inquiries
   - `V7__seed_reference_catalogs.sql` – Initial Telangana/India crops, categories, and nutrient/market references
   - `V8__file_storage.sql` – Stored file metadata table (`storage_keys`, MIME types, ownership)
   - `V9__roles_profiles_addresses_storefronts.sql` – Addresses, `FARMER` storefronts, `WHOLESALE_BUYER` business profiles, `DELIVERY_PARTNER` profiles
   - `V10__farmwise_ai_recommendations_diagnosis_calendar.sql` – Agronomy suitability profiles, saved recommendations, crop diagnosis logs, visual crop calendars, labor records
   - `V11__direct_marketplace_payments_orders_logistics.sql` – Split `seller_orders`, order status timeline, payments, webhook events ledger, payouts, refunds, product/farmer reviews, wishlists, delivery assignments
   - `V12__wholesale_support_telangana_market.sql` – Wholesale quotations, recurring orders, support tickets, order disputes, Telangana mandi additions

> In [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml), `spring.flyway.baseline-on-migrate` is `false`, `spring.flyway.clean-disabled` is `true`, and `app.seed-demo-data` is `false`.

---

## 3. Backend Deployment (Render / Docker)

The repository includes a multi-stage [`backend-spring/Dockerfile`](backend-spring/Dockerfile) (Maven Temurin-21 builder -> Alpine JRE-21 non-root `farmwise` user, exposing port `8080`, `HEALTHCHECK` on `/api/v1/health`) and [`render.yaml`](render.yaml).

### Required Production Environment Variables (`SPRING_PROFILES_ACTIVE=prod`)

- `SPRING_PROFILES_ACTIVE=prod`
- `PORT=8080`
- `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
- `JWT_SECRET` (**Mandatory in `prod`:** minimum 32+ cryptographic characters; `app.jwt.allow-ephemeral-dev-secret` is `false` in `prod`)
- `CORS_ALLOWED_ORIGINS` (exact production origins, e.g., `https://farmwise.ag,https://<site>.netlify.app`)
- `OPENAPI_ENABLED=false` (Swagger/OpenAPI disabled by default in `application-prod.yml`)

### Optional / Integration Variables (Graceful Fallback When Unset)

- **Payments (Razorpay/Stripe):** `PAYMENT_PROVIDER`, `PAYMENT_KEY_ID`, `PAYMENT_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET`
- **Weather (Open-Meteo works keyless by default):** `WEATHER_PROVIDER=open-meteo`, `WEATHER_API_BASE_URL`, `GEOCODING_API_BASE_URL`
- **AI Vision & Advisory:** `AI_PROVIDER`, `AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, `AI_MODEL`
- **Market Prices (Agmarknet/eNAM):** `MARKET_DATA_PROVIDER`, `AGMARKNET_API_URL`, `AGMARKNET_API_KEY`
- **Object Storage (S3/R2):** `STORAGE_PROVIDER=s3`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PUBLIC_BASE_URL`
- **Email/SMTP:** `EMAIL_PROVIDER`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`

### Local Container Stack

Run full PostgreSQL + Spring Boot + Frontend locally using Docker Compose:

```bash
cp .env.example .env
# Populate POSTGRES_PASSWORD and optional keys in .env
docker compose up --build
```

Verify health once started:

```bash
curl -fsS http://localhost:8080/api/v1/health
curl -fsS http://localhost:8080/actuator/health
```

---

## 4. Frontend Deployment (Netlify + Vite 8)

[`netlify.toml`](netlify.toml) configures Netlify with:
- Base directory: `frontend`
- Build command: `npm run build` (`tsc -b && vite build`)
- Publish directory: `dist`
- API proxy fallback (`/api/* -> https://<backend-host>/api/:splat`) and SPA history fallback (`/* -> /index.html`)
- Security headers: `X-Frame-Options = "DENY"`, `X-Content-Type-Options = "nosniff"`, `Referrer-Policy = "strict-origin-when-cross-origin"`, immutable asset caching under `/assets/*`.

Set `VITE_API_BASE_URL` in Netlify environment variables to point to your production backend URL ending in `/api/v1`.

---

## 5. Post-Deploy Verification Steps

1. Confirm `GET /api/v1/health` and `GET /api/v1/public/overview` return `200 OK` with `"defaultCurrency":"INR"`.
2. Register or bootstrap the first `ADMIN` / `SUPER_ADMIN` account securely in the production database (demo seeding is disabled in `prod`).
3. Verify `/app/admin/system-health` lists all active/unconfigured integrations accurately (`open-meteo` configured, payment/AI/SMTP/Agmarknet clearly reporting configured state).
4. Configure the live payment provider webhook URL to `POST https://<backend-host>/api/v1/payments/webhook` with `PAYMENT_WEBHOOK_SECRET` matching your gateway dashboard.
