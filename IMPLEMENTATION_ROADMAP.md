# FarmWise Master Implementation Roadmap

This roadmap governs the incremental upgrade from the Phase 0 baseline (v0.1 / Flyway `V8`) to the full FarmWise v2.0 ecosystem.

---

## Phase 0 — Complete Existing Project Audit *(Completed)*
- Audited backend Java modules, Flyway `V1`–`V8`, Spring Security, integrations, ML dataset mismatch, and React/TypeScript frontend.
- Verified baseline tests: Backend `23/23` JUnit pass; Frontend `12/12` Vitest pass, `tsc` + `eslint` + `vite build` pass.
- Produced the 7 Phase 0 architecture and status documents.

## Phase 1 — Foundation, RBAC & Unified Schema Expansion
- Add Flyway migrations (`V9+`) without altering `V1`–`V8`:
  - Roles: `SUPER_ADMIN`, `WHOLESALE_BUYER`, `DELIVERY_PARTNER` + `permissions` & `role_permissions`.
  - Profiles & Addresses: `addresses`, `farmer_profiles` (verification status, storefront slug, district/mandal, rating cache), `business_profiles`, `delivery_partner_profiles`.
  - Storage entity whitelist expansion (`DISEASE_IMAGE`, `DELIVERY_PROOF`, `FARMER_VERIFY_DOC`, `DISPUTE_EVIDENCE`).
- Backend RBAC & Account updates:
  - Allow `ADMIN` and `SUPER_ADMIN` on standard governance endpoints; restrict critical settings/permissions/admin role assignments to `SUPER_ADMIN`.
  - Add `/api/v1/users/addresses`, profile type updates, session management, and account deactivation endpoints.
  - Ensure Dev seeding includes Telangana sample farmers, wholesale buyers, delivery partners, and super admin alongside existing accounts.

## Phase 2 — Engine 1: FarmWise AI & Farm Intelligence
- **Crop Recommendation Center** (`/api/v1/recommendations`):
  - Persistent `crop_recommendations` & `recommendation_items` tables.
  - Telangana-first seeded crop agronomy profiles (districts, soil types, NPK thresholds, seasonal windows, cost/yield reference ranges with explicit estimation assumptions).
  - Multi-factor explainable scoring returning Top 5 crops, crop comparison, saved recommendation history, and PDF/CSV export.
- **Soil Intelligence Upgrade**:
  - Manual NPK/pH/EC field entry with automated NPK/pH interpretation and fertilizer & soil-amendment guidance.
- **AI Crop Doctor** (`/api/v1/diagnosis`):
  - Persistent `crop_diagnoses` table, image upload validation, `DiseaseDetectionProvider` interface (external AI vision hook + honest unconfigured/uncertain fallback), confidence thresholds, non-diagnostic safety disclaimers.
- **Weather & Visual Crop Calendar**:
  - Clear observed vs forecast metadata, rain/heat alerts, irrigation & sowing advisories.
  - Visual `crop_calendars` (`/api/v1/calendar`) & harvest/labor records integration.

## Phase 3 — Engine 2 Core: Verified Farmers, Storefronts & Unified Direct Marketplace
- Extend `products` safely for **dual seller support** (`SELLER_TYPE`: `SUPPLIER` or `FARMER`) while preserving supplier storefronts.
- Add `product_images`, `wishlists`, `farmer_profiles` public storefront endpoints (`/api/v1/public/farmers/{idOrSlug}`).
- Buyer Marketplace features: multi-criteria search/filter (category, seller type, Telangana district/state, price range, organic verified, wholesale eligible, sort), Product Detail Page, Product Comparison, Saved Wishlists, Product & Farmer Reviews.
- Farmer Direct Listing & Inventory workflows in Frontend & Backend.

## Phase 4 — Multi-Seller Cart, Atomic Checkout & Razorpay-Ready Payment Ledger
- Transactional cart & multi-farmer order splitting (`orders` -> `seller_orders` -> `order_items`).
- Pessimistic/atomic conditional stock deduction (`stock_quantity >= qty`) preventing concurrent oversell.
- Upgraded `PaymentProvider` (`RazorpayPaymentProvider` interface + HMAC-SHA256 webhook & payment signature verification + idempotency keys + honest unconfigured/sandbox handling).
- Immutable financial ledger: `payments`, `refunds`, `commissions`, `farmer_earnings`, `farmer_payouts` + Farmer Earnings & Payouts Dashboard + Admin Settlement workflows.

## Phase 5 — Order Lifecycle State Machine & Delivery Logistics
- Strict `OrderStatusMachine` with `order_status_history` tracking every state transition (`CART` through `DELIVERED`/`COMPLETED`/`CANCELLED`/`REFUNDED`/`DISPUTED`).
- Logistics module (`/api/v1/deliveries`):
  - Delivery Models A (Farmer-managed), B (FarmWise Delivery Partner), C (Customer pickup).
  - `delivery_zones`, `delivery_assignments`, `delivery_status_history`, `delivery_proofs` (image upload).
  - **Delivery Partner Dashboard** (`/app/delivery`).

## Phase 6 — Wholesale B2B Platform
- Bulk marketplace filter, tiered pricing, and MOQ enforcement.
- RFQ / Quotation system (`/api/v1/wholesale`, `/api/v1/quotations`): buyer quote requests, farmer pricing quotes, counter-offer message negotiation (`quotation_messages`), quote acceptance converting into order/PO, GST business invoice export (PDF), and recurring purchase orders (`recurring_purchase_orders`).
- **Wholesale Buyer Dashboard** (`/app/wholesale`).

## Phase 7 — Market Intelligence, Support Tickets & Disputes
- Expand `market_prices` with Telangana mandis (Warangal, Karimnagar, Nizamabad, Khammam, Hyderabad/Bowenpally, Suryapet) honestly flagged as sample reference until live Agmarknet/eNAM credentials exist; compare farmer listing price vs reference mandi modal price.
- Add `/api/v1/support/tickets` & `/api/v1/disputes` tying buyers, sellers, orders, and admins together with unified notifications.

## Phase 8 — Admin & Super Admin Governance Upgrades
- Unified Admin Dashboard covering farmer/supplier/expert/delivery-partner verification, product moderation, split-order monitoring, commission & payout settlement approvals, dispute resolution, logistics assignment, audit logs, and system configuration (`SUPER_ADMIN` only for critical config/permissions).

## Phase 9 — Cinematic Experience, 17-Section Homepage & Full i18n
- Implement **5 original interactive cinematic animation experiences** (Hero Farm Landscape, Smart Farming Drone, Crop Growth Timeline, AI Crop Intelligence Scan, Farmer-to-Buyer Journey) with `prefers-reduced-motion` support and graceful fallbacks.
- Upgrade `HomePage` with all 17 structured sections and 4 working primary CTAs.
- Add full **Telugu (`te`)**, **Hindi (`hi`)**, and **English (`en`)** localization across navigation, homepage, AI tools, and marketplace.

## Phase 10 & 11 — Automated Testing, Security Review & Production Readiness
- Expand backend JUnit 5 + MockMvc tests (RBAC matrix, concurrent checkout stock safety, multi-farmer split orders, payment HMAC verification, state transitions, recommendations, crop doctor, wholesale negotiation, delivery proof, disputes).
- Expand frontend Vitest suite + run full `tsc --noEmit`, `eslint`, `vite build`, and live PostgreSQL smoke validation if PG is active.
- Deliver updated `.env.example`, `DEPLOYMENT_GUIDE.md`, `PRODUCTION_CHECKLIST.md`, `SECURITY_AUDIT.md`, `TESTING_REPORT.md`, and `FINAL_IMPLEMENTATION_REPORT.md`.
