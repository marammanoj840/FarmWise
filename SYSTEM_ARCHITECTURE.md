# FarmWise System Architecture

**Pattern:** Modular Monolithic Spring Boot Backend + SPA React/TypeScript Frontend + PostgreSQL (Neon/Postgres) + Adapter-Based External Integrations  
**Initial Target Region:** Telangana, India (All 33 districts awareness, Kharif/Rabi/Zaid seasons, INR ₹)

---

## 1. High-Level Ecosystem Diagram

```
                        +---------------------------------------+
                        |       React 19 + TypeScript SPA       |
                        |  Public | AI | Market | Role Portals  |
                        +-------------------+-------------------+
                                            | HTTPS / REST JSON + Multipart (/api/v1/*)
                        +-------------------v-------------------+
                        |     Spring Boot 4.2 API (Java 21)     |
                        |  JWT + RBAC + RateLimit + Validation  |
                        +--+--------+--------+--------+------+--+
                           |        |        |        |      |
        +------------------+   +----+---+    |   +----+---+  +------------------+
        |                      |        |    |   |        |                     |
+-------v--------+    +--------v---+  +-v----v---v--+  +--v-----------+   +-----v--------------+
| Engine 1:      |    | Engine 2:  |  | Platform    |  | Storage &    |   | External Adapters  |
| FarmWise AI    |    | Market     |  | Governance  |  | Reports      |   | - Open-Meteo (Live)|
| - Crop Recomm. |    | - Storefrt |  | - Auth/RBAC |  | - FileObject |   | - Razorpay (HMAC)  |
| - Soil Intel   |    | - Direct   |  | - Admin/SA  |  | - S3 Adapter |   | - AI LLM/Vision    |
| - Crop Doctor  |    | - Wholesale|  | - Audit Log |  | - OpenPDF/CSV|   | - Agmarknet/eNAM   |
| - Weather Adv. |    | - Logistics|  | - Disputes  |  |              |   | - SMTP / SMS       |
| - Crop Calendar|    | - Payouts  |  | - Notif.    |  |              |   |                    |
+-------+--------+    +--------+---+  +------+------+  +------+-------+   +--------------------+
        |                      |             |                |
        +----------------------+-------------+----------------+
                               | Spring Data JPA (ddl-auto: validate) + Flyway V1..V14
                        +------v---------------------------------+
                        |     PostgreSQL (Neon / Local PG 18)    |
                        +----------------------------------------+
```

---

## 2. Backend Module Architecture (`com.farmwise.backend`)

| Domain Package | Existing | Target Upgrades / Additions |
|---|---|---|
| `security` & `auth` | `JwtService`, `SecurityConfig`, `RateLimitFilter`, `AuthService` | Add `SUPER_ADMIN`, `WHOLESALE_BUYER`, `DELIVERY_PARTNER`; permission checks; sessions list/revoke; phone OTP verification abstraction; self-deactivation. |
| `user` | `UserEntity`, `UserProfileEntity`, `UserService` | Add `addresses`, `farmer_profiles` (verification & storefront slug), `business_profiles` (wholesale KYC/GST), `delivery_partner_profiles`. |
| `farm`, `crop`, `cultivation` | Farms, crops, varieties, activities, tasks | Add visual `crop_calendars`, harvest records, labor cost/hours tracking, Telangana district/mandal location fields. |
| `soil` | Soil records, field observations, pH suitability | Manual soil NPK/pH/EC entry, auto NPK/pH interpretation, and fertilizer guidance. |
| `recommendation` *(New)* | — | **Crop Recommendation Center**: multi-factor explainable scoring engine (soil NPK/pH/EC/OC, climate/weather, water, season, Telangana regional suitability, budget/risk, mandi/economics) -> Top 5 crops, history, comparison, PDF/CSV export. |
| `diagnosis` *(New)* | — | **AI Crop Doctor**: crop selection, validated image upload (`DISEASE_IMAGE`), `DiseaseDetectionProvider` interface (configurable external Vision AI + honest unconfigured/uncertain fallback), confidence threshold & medical-style agronomic disclaimers. |
| `weather` | Open-Meteo adapter & `WeatherRecordEntity` | Clear observed vs forecast flags, rain/heat/frost operational alerts, irrigation & sowing advisories. |
| `marketplace` | Input products, suppliers, single-seller cart/orders, produce board | **Unified Farmer-to-Buyer Direct E-Commerce**: Farmer storefronts, farmer direct products (retail/wholesale price, MOQ, harvest date, images, verified organic flag), search/filter/sort/compare, wishlists, reviews, atomic stock reservation, multi-seller order splitting (`seller_orders`), full order state machine + history. |
| `payment` & `payout` *(New/Upgraded)* | `ConfigurablePaymentProvider` | Razorpay-ready provider interface, server-side signature & HMAC-SHA256 webhook verification, idempotency keys, `payments`, `refunds`, `commissions`, `farmer_earnings`, `farmer_payouts` ledger. |
| `logistics` *(New)* | — | Delivery Models A (Farmer-managed), B (FarmWise Delivery Partner), C (Customer pickup); `delivery_zones`, `delivery_assignments`, `delivery_status_history`, `delivery_proofs`. |
| `wholesale` *(New)* | `buyers` table | Bulk catalog, tiered pricing, `quotations`, `quotation_items`, `quotation_messages` (counter-offer negotiation), PO generation, invoices, `recurring_purchase_orders`. |
| `marketprice` | Sample mandi dataset & search | Telangana mandi reference support, farmer expected-price vs market-modal comparison & trend analytics. |
| `support` *(New)* | `contact_inquiries` | Order `disputes` & `support_tickets` with buyer/seller/admin resolution workflow. |
| `admin` | Governance, moderation, audit, settings, health | Role/permission governance (`SUPER_ADMIN` separation), farmer verification, payout settlement approvals, dispute resolution, logistics assignment, platform revenue & commission analytics. |
| `storage` | `FileObjectEntity`, `StorageService` | Support `DISEASE_IMAGE`, `DELIVERY_PROOF`, `FARMER_VERIFY_DOC`, `DISPUTE_EVIDENCE` with local dev metadata + S3 adapter. |

---

## 3. Frontend Architecture (`frontend/src`)

- **Public Experience & Cinematic Storytelling**:
  - Updated 17-section `HomePage` featuring 5 original interactive cinematic motion/WebGL/Canvas storytelling experiences (Hero Farm Landscape, Smart Farming Drone, Crop Growth Timeline, AI Crop Intelligence Scan, Farmer-to-Buyer Journey) with `prefers-reduced-motion` support.
  - Public routes: `/`, `/marketplace`, `/marketplace/product/:id`, `/farmers/:slugOrId` (Farmer Storefront), `/market-prices`, `/experts`, `/features`, `/solutions`, `/how-it-works`, `/about`, `/resources`, `/faq`, `/contact`, `/login`, `/register`.
- **Authenticated Workspace (`/app/*`)**:
  - **Farmer Suite**: Dashboard (`/app/farmer`), Crop Recommendation Center (`/app/recommendations`), AI Crop Doctor (`/app/crop-doctor`), Soil Intelligence (`/app/soil`), Farms & Locations (`/app/farms`), Crops & Visual Crop Calendar (`/app/crops`, `/app/calendar`), Cultivation & Labor (`/app/cultivation`), Weather & Advisories (`/app/weather`), Farm Inventory (`/app/inventory`), Finance & P&L (`/app/finance`, `/app/reports`), Farmer Storefront & Listings (`/app/farmer/store`, `/app/produce`), Farmer Orders, Earnings & Payouts (`/app/farmer/orders`, `/app/farmer/payouts`), AI Assistant (`/app/assistant`), Experts (`/app/experts`).
  - **Buyer Suite**: Marketplace (`/app/marketplace`), Product Detail & Compare (`/app/marketplace/product/:id`), Cart & Split-Order Checkout (`/app/cart`, `/app/checkout`), Orders & Tracking (`/app/orders`, `/app/buyer`), Saved Wishlists (`/app/wishlists`), Support & Disputes (`/app/support`).
  - **Wholesale B2B Suite**: Wholesale Portal (`/app/wholesale` — bulk marketplace, RFQ builder, negotiations, POs, invoices, recurring orders).
  - **Delivery Partner Suite**: Delivery Portal (`/app/delivery` — assigned pickups, status updates, delivery proof upload, history).
  - **Supplier & Expert Suites**: Preserved `/app/supplier` and `/app/expert`.
  - **Admin & Super Admin Suite**: `/app/admin` (KPIs, farmer/expert/supplier verification, product moderation, orders, payouts/settlements, disputes, delivery zones/assignments, users/roles, audit logs, system settings, integration health).
- **Internationalization (`i18n.tsx`)**: Full **English (`en`)**, **Telugu (`te`)**, and **Hindi (`hi`)** support persisted in profile & `localStorage`.

---

## 4. Key Architectural Principles

1. **Zero Fabricated Live Data**: Unconfigured external services (payments, AI vision/chat, mandi APIs, SMS, S3) report their exact status honestly; sample data carries explicit sample flags; AI outputs carry confidence scores and disclaimers.
2. **Server-Side Authority**: Pricing, discounts, MOQ, stock deduction, commission splits, payment verification, and state-machine transitions execute exclusively in transactional backend services.
3. **Backward Compatibility**: All existing V1–V8 endpoints, supplier store flows, expert consultation flows, and test accounts continue working seamlessly.
