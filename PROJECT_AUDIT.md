# FarmWise Project Audit Report (Phase 0 Baseline)

**Audit Date:** 2026-12-02  
**Repository:** `c:\Users\maram\Desktop\FarmWise`  
**Git Branch & Head:** `main` (`f40b8a8` — clean working tree)  
**Target Initial Market:** Telangana, India (currency: INR / ₹; expandable pan-India & internationally)

---

## 1. Executive Summary

FarmWise already contains a solid, compiling, test-passing full-stack foundation built on **Spring Boot 4.2.0 (Java 21)**, **PostgreSQL + Flyway (`V1`–`V8`)**, and **React 19 + TypeScript + Vite + Tailwind CSS v4** deployed to **Netlify** (frontend) and **Render** (backend, backed by Neon PostgreSQL in production).

However, comparing the existing implementation against the complete **FarmWise Master Product Vision** reveals critical structural gaps:
1. **Engine 1 (FarmWise AI)** currently lacks a dedicated **Crop Recommendation Center** (`N/P/K`, EC, soil organic carbon, Telangana district/mandal/village, irrigation, season, budget, and top-5 multi-factor scored recommendations), **AI Crop Doctor** (leaf/crop photo diagnosis with upload, validation, configurable AI vision adapter, confidence thresholds, and safety disclaimers), automated **Soil Comparison / Fertilizer Guidance**, and a visual **Crop Calendar**.
2. **Engine 2 (FarmWise Market)** is currently **input-supplier-centric** (`suppliers` -> `products` -> `cart` -> `orders`) rather than a full **Farmer-to-Buyer Direct E-Commerce Marketplace**. Farmers can currently only post `produce_listings` with text `produce_inquiries`; buyers cannot add farmer produce directly to a unified cart, split multi-farmer orders, verify payments, track delivery partners, manage returns/disputes, or run structured **Wholesale B2B** RFQ/negotiations/POs/recurring orders.
3. **RBAC & Profiles** currently support `ADMIN`, `FARMER`, `CUSTOMER`, `EXPERT`, `SUPPLIER`, `BUYER`, but lack `SUPER_ADMIN`, `WHOLESALE_BUYER`, `DELIVERY_PARTNER`, fine-grained permissions, farmer verification badges, public farmer storefronts, saved products (wishlists), and address books.
4. **Cinematic Experience & Localization** currently include one 3D hero widget (`FarmHero3D`) and English/partial-Hindi UI strings; Telugu (`te`) and full Hindi (`hi`)/English (`en`) coverage plus 5 distinct cinematic storytelling animations and all 17 homepage sections are missing.

---

## 2. Verified Baseline Health & Build Status

| Check | Command | Outcome | Notes |
|---|---|---|---|
| Backend Tests | `mvn test` (JDK 21.0.5) | **PASS (23/23)** | Ran on H2 PG-mode with Flyway `V1`–`V8` (`AuthIntegrationTest`, `FarmPlatformDomainTest`, `FarmWiseBackendApplicationTests`, `HealthControllerTest`, `ProductionProfileSecurityTest`, `RateLimitFilterTest`, `SecurityAndOwnershipTest`, `StorageServiceTest`). Note: host default `JAVA_HOME` is JDK 17; JDK 21 must be selected on `JAVA_HOME`/`PATH`. |
| Frontend Unit Tests | `npm test` (Vitest 5.1.2) | **PASS (12/12)** | `geolocation.test.ts` (8) + `App.test.tsx` (4). |
| Frontend Typecheck | `npm run typecheck` | **PASS (exit 0)** | `tsc --noEmit` |
| Frontend Lint | `npm run lint` | **PASS (0 errors)** | 7 non-blocking warnings (`react-refresh/only-export-components`, React Hook Form `watch()` compiler warnings). |
| Frontend Prod Build | `npm run build` | **PASS (4.24s)** | `vite build` bundles routes cleanly; `vendor-three` (~935 kB) chunk warning noted. |

---

## 3. Existing Working Features (To Preserve)

- **Authentication & JWT Security**: Registration, login, logout, BCrypt (cost 12), Nimbus HS256 JWT access tokens, SHA-256 hashed refresh token rotation & reuse detection, email verification & password reset token workflows, bucket-based `RateLimitFilter`, CORS, HSTS/frame headers.
- **Core Farm & Cultivation Management**: Farms CRUD + `farm_locations` (village, district, state, lat/lon), crop catalog & varieties (`V7` seed), `farm_crops` lifecycle, `cultivation_activities`, `cultivation_tasks`.
- **Soil & Field Observations**: Manual `soil_records` CRUD, `crop_observations` CRUD, `crop_knowledge_base` search, basic pH filter (`GET /api/v1/soil/knowledge/suitability`).
- **Inventory & Farm Finance**: Input `inventory_items` & `inventory_transactions`, `expenses`, `income`, P&L summary by farm & crop, real CSV & OpenPDF binary report downloads (`EXPENSES`, `INCOME`, `FINANCE_PNL`, `FARMS`, `CROPS`, `INVENTORY`, `ACTIVITIES`).
- **Weather & AI Assistant**: Live HTTP integration with **Open-Meteo** (geocoding + forecast) persisting `weather_records`; conversational `AssistantService` with agronomic reference fallback and external AI adapter hook.
- **Input Supplier Marketplace & Produce Board**: Supplier profiles, categories, product catalog, cart, checkout with stock check, order creation, farmer `produce_listings` + `produce_inquiries`, `market_prices` (honestly flagged `is_sample_data = true` when Agmarknet/eNAM keys are absent).
- **Experts, Notifications & Admin**: Expert profiles, consultation requests, appointments, expert reviews, in-app notifications & preferences, admin user management, moderation, audit logs, contact inquiries, system settings, system health.
- **Storage**: Metadata tracking in `file_objects` + optional S3-compatible upload adapter (`S3CompatibleStorageProvider`).

---

## 4. Broken, Incomplete, Duplicate & Missing Features

### 4.1 Broken / Mismatched Legacy Items
- **Legacy Python ML (`ml/prediction/predictor.py` vs `ml/datasets/Crop_recommendation.csv`)**: `Crop_recommendation.csv` has columns `temperature,humidity,ph,water availability,season,label` (1,400 rows), whereas `predictor.py` expects `N,P,K,temperature,humidity,ph,rainfall`, and `ml/models/` contains **no trained `.joblib` model or `model_manifest.json`**. The Spring Boot backend does not invoke the Python ML script.
- **Payment Checkout State**: Existing `ConfigurablePaymentProvider` marks orders as `PENDING_PAYMENT_CONFIG` / `UNCONFIGURED` when gateway credentials are missing, and has **no payment verification callback, webhook signature validation, idempotency key, refunds ledger, commissions table, or farmer payout/settlement system**.
- **Storage Entity Whitelist Gap**: `StorageService.ALLOWED_ENTITY_TYPES` only permits `FARM_PHOTO`, `CROP_PHOTO`, `PRODUCT_IMAGE`, `USER_AVATAR`, `DOCUMENT` — missing `DISEASE_IMAGE`, `DELIVERY_PROOF`, `FARMER_VERIFY_DOC`, and `DISPUTE_EVIDENCE`.
- **Produce Inquiry vs. Order Gap**: Farmer produce listings cannot be purchased via cart/checkout; no order splitting (`seller_orders`) exists when buying from multiple sellers/farmers.
- **Product Search & Multi-Image**: `MarketplaceService.listPublicProducts` only filters `q` OR `categoryId` (not combined filters + state/district/price/min-max/organic/wholesale/rating/sort) and lacks multi-image gallery (`product_images`) or wishlist persistence.

### 4.2 Security & Architecture Debt
- **Admin Role Check**: `SecurityConfig` checks `.hasRole("ADMIN")` and `SecurityUtils.isAdmin()` checks only `ROLE_ADMIN` — must be updated to allow both `ADMIN` and `SUPER_ADMIN` appropriately while restricting super-admin-only operations (`system_settings`, permission assignments, admin creation) to `SUPER_ADMIN`.
- **Phone Verification & Session Management**: No OTP/phone verification state, no user session listing/revocation API beyond refresh token revocation on logout, no self-service account deactivation flow.
- **Multi-Seller Order Authorization**: `OrderEntity` is tied only to `user_id` (buyer) while `order_items` references `supplier_id` (required non-null `REFERENCES suppliers(id)`!). Direct farmer products/orders cannot currently reuse `order_items` without relaxing/extending `supplier_id` or introducing unified `seller_orders`.
- **Stock Concurrency Risk**: `MarketplaceService.checkout` checks `ci.getQuantity() > product.getStockQuantity()` in application memory without pessimistic locking or atomic SQL conditional decrement (`WHERE stock_quantity >= :qty`). Concurrent checkouts can oversell inventory.
- **Hardcoded Role List in `AdminService.getStats()`**: Counts only `FARMER, EXPERT, SUPPLIER, BUYER, ADMIN`.

### 4.3 Missing Modules Required by the Master Plan
1. **Dedicated Crop Recommendation Center** (Telangana district/mandal/village, soil NPK/EC/OC, water/irrigation, season, budget/risk -> explainable top-5 crops with costs, yield range, revenue, profit, risks, limitations, save/compare/export).
2. **AI Crop Doctor** (crop selection, image upload/validation, `DiseaseDetectionProvider`, confidence scoring, uncertain fallback, chemical safety disclaimers).
3. **Soil Intelligence Upgrades** (NPK/pH auto-interpretation, fertilizer guidance, soil improvement actions, PDF/image lab upload, soil test comparison).
4. **Farm Crop Calendar & Harvest/Labor Extensions** (visual seasonal crop calendar, sowing-to-harvest milestone tracking).
5. **Farmer Verification & Public Farmer Storefronts** (`/farmers/:id`, verified badge, farm photos, public listings, ratings/reviews, PII-safe public API).
6. **Direct Farmer-to-Buyer E-Commerce** (farmer direct listings with retail + wholesale price, MOQ, harvest date, expected availability, delivery models, buyer reviews & wishlists, multi-farmer cart & checkout order splitting).
7. **Indian Payment Gateway Abstraction (Razorpay-ready + Idempotency + Webhooks + Commissions + Settlements + Farmer Payouts + Refunds)**.
8. **Order Lifecycle State Machine & Delivery Logistics Engine** (Models A: Farmer-managed, B: FarmWise Delivery Partner, C: Customer pickup; `DELIVERY_PARTNER` role & dashboard; delivery zones, assignments, status history, delivery proof image uploads).
9. **Wholesale B2B Platform** (`WHOLESALE_BUYER` role, bulk catalog, tiered/MOQ pricing, RFQ, farmer quotations, counter-offer negotiation, POs, invoices, recurring purchase orders).
10. **Support Tickets, Order Disputes & Unified Notification Triggers**.
11. **5 Original Cinematic Storytelling Animations + Full 17-Section Homepage + Telugu (`te`) / Hindi (`hi`) / English (`en`) i18n**.

---

## 5. Deployment Blockers Identified
- **Missing Live External Credentials** (expected for sandbox/local dev, must remain fail-closed / honestly flagged in prod unless configured): Payment gateway (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), AI Vision/LLM API (`AI_API_KEY`), S3 bucket credentials, SMTP/SMS credentials, Agmarknet/eNAM API key.
- **PostgreSQL Runtime Alignment**: Backend tests currently run on H2 PostgreSQL compatibility mode (`application-test.yml`). All new Flyway migrations (`V9+`) must remain strictly compatible with **both PostgreSQL (Neon / PostgreSQL 18)** and H2 PG mode so `mvn test` and Neon deployments both succeed without SQL dialect errors.
