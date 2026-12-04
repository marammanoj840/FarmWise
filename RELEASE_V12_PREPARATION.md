# FarmWise V12 Release Preparation, Database Safety & Integration Guide

**Release Branch:** `release/farmwise-v12` (branched cleanly from `main` at `f40b8a8`)  
**Production Baseline Currently Live:** Commit `f40b8a8` | Neon `wispy-frost-48049545` (`br-billowing-boat-arewlg2s`, Flyway **V8**)  
**Target Schema Version:** Flyway **V12** (`V9`–`V12` dry-run validated on Neon clone `br-quiet-field-arnqv9nn`)

---

## 1. Detailed Change Summary (Since Commit `f40b8a8`)

### A. Database Schema (`V9`–`V12`)
- **V9 (`V9__roles_profiles_addresses_storefronts.sql`):** Adds `SUPER_ADMIN`, `WHOLESALE_BUYER`, and `DELIVERY_PARTNER` roles, `permissions` + `role_permissions` tables, `addresses`, `farmer_profiles` (storefront slugs, districts/mandals/villages, admin verification, admin-controlled organic flag), `business_profiles`, `delivery_partner_profiles`, plus user phone verification/deactivation columns and soil `ec_ds_m` column.
- **V10 (`V10__farmwise_ai_recommendations_diagnosis_calendar.sql`):** Adds `crop_agronomy_profiles` (12 seeded agronomic crop profiles linked cleanly to existing `crops` IDs), `crop_recommendations`, `recommendation_items`, `crop_diagnoses`, `crop_calendars`, and `farm_labor_records`.
- **V11 (`V11__direct_marketplace_payments_orders_logistics.sql`):** Expands `product_categories` (5 farmer direct categories), expands `products` for unified `FARMER` + `SUPPLIER` listings (`ALTER TABLE products ALTER COLUMN supplier_id DROP NOT NULL`), adds `product_images`, `wishlists`, `seller_orders` (split commissions & net seller INR), `order_status_history`, `payments`, `refunds`, `farmer_payouts`, `farmer_earnings`, `commissions`, `delivery_zones` (5 Telangana corridors), `delivery_assignments`, `delivery_status_history`, and `delivery_proofs`.
- **V12 (`V12__wholesale_support_telangana_market.sql`):** Adds `quotations`, `quotation_items`, `quotation_messages`, `recurring_purchase_orders`, `support_tickets`, `disputes`, 8 Telangana sample mandi rows (`is_sample_data = TRUE`), and `system_settings` entries (`platform_commission_pct=5.0`, `primary_launch_region=Telangana, India`).

### B. Backend Modules (`backend-spring`)
- **FarmWise AI Engine:** Explainable Top-5 crop recommendation center (`/api/v1/recommendations`, CSV/PDF exports), manual soil record entry & automated health analysis (`/api/v1/soil/*`), AI Crop Doctor (`/api/v1/diagnosis` with honest `AI_VISION_UNCONFIGURED` fallback), Visual Crop Calendars (`/api/v1/calendar`), Farm Labor ledger (`/api/v1/cultivation/labor`), Telangana weather advisories (`OpenMeteoWeatherProvider`).
- **FarmWise Market & Logistics:** Public zero-PII farmer storefronts (`/api/v1/public/farmers/**`), unified marketplace search/filter/compare, atomic stock checkout with multi-seller split `seller_orders`, HMAC-SHA256 payment verification (`/api/v1/payments/verify`) and idempotent webhook verification (`/api/v1/payments/webhook`), pre-dispatch cancel & stock restoration, B2B wholesale RFQ/PO/PDF invoices (`/api/v1/wholesale/**`), delivery assignments & proof uploads (`/api/v1/deliveries/**`), support tickets & disputes (`/api/v1/support/**`), farmer payouts & commission settings (`/api/v1/admin/**`).

### C. Frontend (`frontend`) & Config
- **Cinematic Experience:** 5 interactive scenes (`HeroFarmLandscape`, `SmartFarmingDroneScene`, `CropGrowthTimelineScene`, `AiCropDoctorScanScene`, `FarmToBuyerJourneyScene`) integrated across a 17-section [`HomePage.tsx`](frontend/src/pages/public/HomePage.tsx) with 4 primary CTAs and runtime English / Telugu (`te`) / Hindi (`hi`) switching.
- **New & Upgraded Portals:** Standalone `/dashboard`, `/crop-recommendations`, `/seller/products`, `/seller/orders`, public `/farmers/:slugOrId`, `/marketplace/product/:id`, plus `/app/crop-doctor`, `/app/calendar`, `/app/farmer/store`, `/app/wholesale`, `/app/delivery`, `/app/support`, upgraded `AdminUsersPage` / `AdminModerationPage`, and updated `App.test.tsx` + `CoreScreens.test.tsx`.
- **Blueprint & Env Config:** Updated `.env.example` (`PAYMENT_WEBHOOK_SECRET=`) and [`render.yaml`](render.yaml) (`CORS_ALLOWED_ORIGINS` including `https://myfarmwise.netlify.app,https://*.netlify.app`).

---

## 2. Neon Database Safety, Validation & Rollback Strategy

### Verified Production State (`br-billowing-boat-arewlg2s`)
- **Neon Project:** `wispy-frost-48049545` (`farmwise-db`, PostgreSQL 18, `aws-us-west-2`)
- **Production Branch:** `br-billowing-boat-arewlg2s` (`production`) remains untouched at **Flyway V8** (`46` tables, `21` users, `6` farms, `0` products, `0` orders, `12` market_prices).
- **Pre-Release Verified Backup Snapshot:** `snap-plain-cherry-arfiyirz` (`pre-v12-release-snapshot`, created `2026-12-03T17:28:09Z` from `br-billowing-boat-arewlg2s`).

### Dry-Run Validation Results (`br-quiet-field-arnqv9nn`)
- Created isolated Neon branch `br-quiet-field-arnqv9nn` (`v12-migration-dryrun`) from `br-billowing-boat-arewlg2s`.
- Executed `V9` -> `V10` -> `V11` -> `V12` sequentially inside transactional batches against production data:
  - **Result:** All 4 migrations succeeded cleanly with **0 SQL/FK errors**.
  - **Schema Expansion:** `46` -> **`77` tables**.
  - **Zero Data Loss Verified:** `users` = `21`, `farms` = `6` (100% intact); `roles` = `9`, `permissions` = `9`, `crop_agronomy_profiles` = `12`, `delivery_zones` = `5`, `market_prices` = `20`.

### Compatibility, Backup & Rollback Strategy
1. **Additive-Only Forward Migrations:** `V9`–`V12` contain no `DROP TABLE`, `TRUNCATE`, or destructive column drops. Existing nullable/non-null columns remain backwards-compatible (`supplier_id` relaxed to nullable in `V11` with `seller_type` defaulting to `'SUPPLIER'`).
2. **Pre-Migration Backup Command (Before Applying to Production):**
   - Take an immutable Neon snapshot via Neon Console / CLI (`neonctl branches snapshot br-billowing-boat-arewlg2s --project-id wispy-frost-48049545 --name pre-v12-$(date +%Y%m%d%H%M)`) and optional `pg_dump -Fc "$DATABASE_URL" -f farmwise_pre_v12.dump`.
3. **Rollback / Disaster Recovery Procedure:**
   - **Application Rollback:** Redeploy commit `f40b8a8` on Render & Netlify if an application regression occurs immediately post-deploy (schema additions in `V9`–`V12` are backward-compatible with read/write defaults for core `users`/`farms`/`orders` tables).
   - **Database Point-in-Time / Snapshot Restore:** If schema reversion to V8 is strictly required, restore production from snapshot `snap-plain-cherry-arfiyirz` (or the latest pre-deploy snapshot) using Neon Console **Restore Snapshot** (or `pg_restore` into a clean target) and roll Render back to commit `f40b8a8`. Never run `flyway clean` (`spring.flyway.clean-disabled: true`).

---

## 3. Phase 4 — Integration Readiness Configuration Instructions

Set these variables in the **Render Web Service Dashboard** (`farmwise-backend`) and **Netlify Site Settings** (`myfarmwise`) before going live with paid traffic:

### 1. Payment Gateway & Webhook Secrets (Razorpay / Stripe Adapter)
- `PAYMENT_PROVIDER=razorpay` *(or `stripe`)*
- `PAYMENT_KEY_ID=<gateway-key-id>`
- `PAYMENT_KEY_SECRET=<gateway-key-secret>`
- `PAYMENT_WEBHOOK_SECRET=<separate-webhook-hmac-secret>`
- **Webhook URL to register in gateway dashboard:** `https://farmwise-backend-6do0.onrender.com/api/v1/payments/webhook`
- **Security Note:** Signature header `X-Razorpay-Signature` or `X-FarmWise-Signature` is verified via constant-time HMAC-SHA256 in `ConfigurablePaymentProvider`. Leave `PAYMENT_PROVIDER=unconfigured` until live keys are issued.

### 2. S3 / Cloudflare R2 Object Storage
- `STORAGE_PROVIDER=s3`
- `S3_BUCKET=farmwise-production-media`
- `S3_REGION=auto` *(or AWS region such as `ap-south-1`)*
- `S3_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com`
- `S3_ACCESS_KEY=<r2-or-s3-access-key>`
- `S3_SECRET_KEY=<r2-or-s3-secret-key>`
- `S3_PUBLIC_BASE_URL=https://media.farmwise.ag` *(or public R2 custom domain)*
- `STORAGE_MAX_FILE_SIZE_BYTES=10485760`
- **Verification:** Confirm `GET /api/v1/storage/status` returns `{"configured":true,...}`.

### 3. Outbound Email (SMTP) & Optional SMS
- `EMAIL_PROVIDER=smtp`
- `SMTP_HOST=<smtp-host>` *(e.g. `smtp.resend.com` / `smtp.sendgrid.net` / Amazon SES)*
- `SMTP_PORT=587`
- `SMTP_USER=<smtp-username>`
- `SMTP_PASSWORD=<smtp-password>`
- `SMTP_FROM=noreply@farmwise.ag`
- Optional SMS: `SMS_PROVIDER=<provider>`, `SMS_API_KEY=<key>`

### 4. AI Vision & Agricultural Assistant
- `AI_PROVIDER=openai` *(or `gemini` / compatible HTTP endpoint)*
- `AI_PROVIDER_URL=<chat-or-vision-endpoint>`
- `AI_PROVIDER_API_KEY=<secret-api-key>`
- `AI_MODEL=<model-id>`
- When unset (`AI_PROVIDER=none`), Crop Doctor honestly returns `AI_VISION_UNCONFIGURED` (`confidenceScore: 0.0`) and never fabricates chemical prescriptions.

### 5. Weather Provider (Open-Meteo — Ready Out of Box)
- `WEATHER_PROVIDER=open-meteo`
- `WEATHER_API_BASE_URL=https://api.open-meteo.com/v1`
- `GEOCODING_API_BASE_URL=https://geocoding-api.open-meteo.com/v1`
- Verified live on Render (`HTTP 200` for Warangal, Telangana with zero API key needed).

### 6. Agmarknet / eNAM Live Market Feed
- Default safe fallback: `MARKET_DATA_PROVIDER=sample` (serves 20 sample benchmark rows tagged `isSampleData=true`).
- For live government market feed:
  - `MARKET_DATA_PROVIDER=agmarknet`
  - `AGMARKNET_API_URL=<endpoint>`
  - `AGMARKNET_API_KEY=<data-gov-in-key>`

### 7. CORS & Frontend API Configuration
- **Backend (`Render`):** `CORS_ALLOWED_ORIGINS=https://myfarmwise.netlify.app,https://farmwise.ag` *(restrict wildcard origins once custom domain is final)*
- **Frontend (`Netlify`):** `VITE_API_BASE_URL=https://farmwise-backend-6do0.onrender.com/api/v1`
- **Auth & Core (`Render`):** `SPRING_PROFILES_ACTIVE=prod`, `JWT_SECRET=<64-char-random-secret>`, `OPENAPI_ENABLED=false`.
