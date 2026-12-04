# FarmWise Security Audit

**Assessment Basis:** Direct codebase inspection of [`SecurityConfig.java`](backend-spring/src/main/java/com/farmwise/backend/security/SecurityConfig.java), [`MarketplaceController.java`](backend-spring/src/main/java/com/farmwise/backend/marketplace/MarketplaceController.java), [`application.yml`](backend-spring/src/main/resources/application.yml), [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml), [`netlify.toml`](netlify.toml), and executed automated security/ownership/payment tests.

---

## 1. Authentication & Session Architecture

- **Password Hashing:** `BCryptPasswordEncoder(12)` configured in [`SecurityConfig.java`](backend-spring/src/main/java/com/farmwise/backend/security/SecurityConfig.java#L110-L113).
- **Stateless JWT & Refresh Token Rotation:**
  - Short-lived access tokens (`JWT_ACCESS_TOKEN_MINUTES`, default 15 min) + opaque refresh tokens stored in PostgreSQL (`V2__auth_and_user_management.sql`) supporting single/all-session revocation and `/auth/logout` token invalidation.
  - Ephemeral JWT dev secret generation is strictly disabled when `prod` profile is active (`app.jwt.allow-ephemeral-dev-secret: false` in [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml#L39); verified by `ProductionProfileSecurityTest`).
- **Session Tracking & Account Lifecycle:** Users can inspect active sessions, revoke individual/all sessions, verify email tokens, trigger forgot/reset password tokens, and deactivate their accounts.

---

## 2. Role-Based Access Control (RBAC) & Privilege Boundaries

All authorization is enforced server-side via Spring Security `@PreAuthorize` method security (`@EnableMethodSecurity`) and URL matchers in [`SecurityConfig.java`](backend-spring/src/main/java/com/farmwise/backend/security/SecurityConfig.java):

- **Supported Roles (`8`):** `SUPER_ADMIN`, `ADMIN`, `FARMER`, `SUPPLIER`, `BUYER`, `WHOLESALE_BUYER`, `DELIVERY_PARTNER`, `EXPERT`.
- **Self-Escalation Prevention:** Public registration restricts users from registering as `ADMIN` or `SUPER_ADMIN` (verified by `ComprehensivePlatformIntegrationTest`).
- **Admin Endpoints (`/api/v1/admin/**`):** Restricted to `hasAnyRole("ADMIN", "SUPER_ADMIN")`. Non-admin tokens attempting user moderation, commission settings changes, payout settlement, or audit log reads receive `403 Forbidden`.
- **Resource Ownership Checks:** Farmers, suppliers, buyers, wholesalers, delivery partners, and experts are isolated to resources owned by or assigned to their authenticated principal (e.g., cross-farmer farm edits, cross-user cart/order reads, and unauthorized delivery status mutations are rejected server-side; verified in `SecurityAndOwnershipTest` and `ComprehensivePlatformIntegrationTest`).

---

## 3. Public Storefront PII & Certification Integrity

- **Zero PII Exposure:** Public endpoints `GET /api/v1/public/farmers` and `GET /api/v1/public/farmers/{slugOrId}` expose only storefront branding, district/state region, delivery/pickup capabilities, public ratings, and approved products — excluding email addresses, phone numbers, and street addresses (verified by integration test assertion).
- **Tamper-Proof Verification & Organic Badges:** Farmers updating their storefront profile or creating products cannot self-assign `verified` or `organicCertified`; those flags are forcibly initialized to `false` / `PENDING` unless explicitly approved by an `ADMIN` or `SUPER_ADMIN`.

---

## 4. E-Commerce Concurrency, Payments & Webhook Security

- **Atomic Stock Deduction:** Checkout uses conditional atomic SQL stock updates (`stock_qty >= requested_qty`) inside a transactional boundary, preventing negative inventory or race-condition overselling (`ComprehensivePlatformIntegrationTest` asserts `409 Conflict` / business error when stock is exhausted).
- **Server-Side Totals & Split Commission Calculation:** Product totals, wholesale price applicability (`qty >= wholesaleMinQty`), platform commission %, and farmer net payable amounts are computed exclusively on the backend.
- **HMAC-SHA256 Payment & Webhook Verification:**
  - Checkout verification (`POST /api/v1/payments/verify`) checks the HMAC-SHA256 signature against `PAYMENT_KEY_SECRET` before marking an order `PAID` / `CONFIRMED`.
  - Webhook receiver (`POST /api/v1/payments/webhook`) validates `X-Razorpay-Signature` / `X-FarmWise-Signature` against `PAYMENT_WEBHOOK_SECRET`, rejecting tampered signatures with `401 Unauthorized` and deduplicating repeated event IDs idempotently in PostgreSQL (verified in `PaymentWebhookSettlementIntegrationTest`).

---

## 5. Upload Validation, Rate Limiting & Error Hygiene

- **File Upload Validation (`StorageService`):** Validates non-empty payload, maximum size (`STORAGE_MAX_FILE_SIZE_BYTES`, default 10MB), and MIME/content allowlist across document/image contexts (`StorageServiceTest`: 7 unit tests pass; unsupported MIME types on Crop Doctor leaf image uploads return `422 Unprocessable Entity`).
- **Rate Limiting (`RateLimitFilter`):** Separate per-IP token buckets for authentication endpoints (`RATE_LIMIT_AUTH_RPM=20`) and general API routes (`RATE_LIMIT_API_RPM=120`) verified by `RateLimitFilterTest` (`4` tests).
- **HTTP Hardening & Error Leakage Protection:**
  - Security headers configured on both backend (`X-Content-Type-Options`, `X-Frame-Options: DENY`, HSTS `max-age=31536000; includeSubDomains`) and Netlify edge ([`netlify.toml`](netlify.toml)).
  - Stack traces, binding errors, and exception messages are suppressed from API error JSON (`application.yml` lines 27–30).

---

## 6. Residual Recommendations Before High-Scale Public Launch

1. **Distributed Rate Limiting:** Current `RateLimitFilter` uses in-memory per-instance buckets; if horizontally scaling backend instances behind a load balancer, back rate limiting with Redis (e.g., Upstash Redis / Bucket4j Redis) and ensure `server.forward-headers-strategy` only trusts known proxy hops.
2. **Webhook Secret Separation & Replay Window:** Always configure distinct non-empty values for `PAYMENT_KEY_SECRET` and `PAYMENT_WEBHOOK_SECRET` in production (`fail closed` if `PAYMENT_PROVIDER != unconfigured`).
3. **Production CORS Lockdown:** Replace wildcard deployment preview origins (`https://*.netlify.app`, `https://*.pages.dev`) in `CORS_ALLOWED_ORIGINS` with your exact canonical production domains prior to financial go-live.
4. **Malware Scanning for Uploaded PDFs/Images:** When live S3/R2 storage is enabled, add asynchronous object AV scanning on uploaded soil laboratory PDFs and delivery proof images before public distribution.
