# FarmWise Production Readiness Checklist

Use this verification checklist before enabling live traffic, farmer payouts, or real payment processing in production.

---

## 1. Secrets, Profiles & Runtime Hardening

- [ ] `SPRING_PROFILES_ACTIVE=prod` is explicitly set in the backend runtime.
- [ ] `JWT_SECRET` is a cryptographically random secret (>= 32 characters); verified [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml) keeps `app.jwt.allow-ephemeral-dev-secret: false`.
- [ ] `app.seed-demo-data` is `false` (default in [`application-prod.yml`](backend-spring/src/main/resources/application-prod.yml)); no demo test accounts exist in the production database.
- [ ] `OPENAPI_ENABLED=false` (Swagger UI and `/v3/api-docs` are disabled in production).
- [ ] `management.endpoint.health.show-details: never` is preserved so internal datasource or host metadata is not leaked publicly.
- [ ] `server.error.include-message`, `include-binding-errors`, and `include-stacktrace` remain `never`.

---

## 2. Database & Migrations

- [ ] PostgreSQL / Neon connection string enforces TLS (`sslmode=require`).
- [ ] Flyway migrations `V1` through `V12` applied cleanly against the target PostgreSQL schema (`flyway_schema_history` verified at version `12`).
- [ ] `spring.flyway.clean-disabled: true` and `spring.flyway.baseline-on-migrate: false` remain enforced.
- [ ] Automated Neon branches / `pg_dump` snapshots and point-in-time recovery retention are scheduled.

---

## 3. CORS, Headers & Rate Limiting

- [ ] `CORS_ALLOWED_ORIGINS` (or `CORS_ORIGINS`) is restricted exclusively to the verified production frontend domain(s); remove wildcards or localhost entries before strict launch.
- [ ] Reverse proxy forwards client IP headers (`server.forward-headers-strategy: framework` is enabled) so `RateLimitFilter` enforces `RATE_LIMIT_AUTH_RPM` (default `20`) and `RATE_LIMIT_API_RPM` (default `120`) per real client IP rather than the proxy IP.
- [ ] Frontend CSP / HTTP security headers from [`netlify.toml`](netlify.toml) (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) are active on edge responses.

---

## 4. External Service Integrations

- [ ] **Payment Gateway:** Set `PAYMENT_PROVIDER`, `PAYMENT_KEY_ID`, `PAYMENT_KEY_SECRET`, and `PAYMENT_WEBHOOK_SECRET`. Test webhook HMAC-SHA256 delivery (`X-Razorpay-Signature` / `X-FarmWise-Signature`) against `POST /api/v1/payments/webhook` and verify idempotency on duplicate event IDs.
- [ ] **Object Storage (S3 / R2):** Set `STORAGE_PROVIDER=s3`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and `S3_PUBLIC_BASE_URL` so farmer storefront photos, soil lab PDFs, crop doctor images, and delivery proofs persist to durable cloud storage rather than metadata-only mode.
- [ ] **Email / SMTP:** Configure `EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` for verification emails, password resets, and order alerts.
- [ ] **Weather & Geocoding:** Confirm outbound HTTPS egress from the backend container to `api.open-meteo.com` and `geocoding-api.open-meteo.com` succeeds.
- [ ] **AI & Mandi Feeds (Optional):** If enabling live plant-pathology vision (`AI_PROVIDER`, `AI_PROVIDER_API_KEY`) or live Agmarknet/eNAM rates (`MARKET_DATA_PROVIDER=agmarknet`, `AGMARKNET_API_KEY`), verify responses and rate quotas via `/app/admin/system-health`.

---

## 5. Marketplace & Role Governance Bootstrap

- [ ] Provision the initial `SUPER_ADMIN` / `ADMIN` account out-of-band via secure administrative script/SQL.
- [ ] Configure platform commission rate and settlement rules via `PUT /api/v1/admin/settings/{key}` (or the **Commission & Settings** tab in `/app/admin/moderation`).
- [ ] Verify farmer storefronts, organic certifications, input suppliers, experts, and delivery partners undergo Admin verification review before receiving public verification badges.

---

## 6. Build & Automated Test Gates

- [ ] `mvn test` passes cleanly (last verified: 27/27 tests passing).
- [ ] Frontend `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` pass with 0 errors (last verified: 14/14 Vitest tests, 0 TS errors, 0 ESLint errors, Vite build 3.09s).
