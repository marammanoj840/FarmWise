# FarmWise Deployment Status (Phase 0 Baseline)

**Frontend Target:** Netlify (`netlify.toml`)  
**Backend Target:** Render (`render.yaml`)  
**Database Target:** Neon PostgreSQL (`postgresql://<host>/<db>?sslmode=require`)

---

## 1. Current Deployment Configuration Audit

| Component | File / Config | Current State | Verification Notes |
|---|---|---|---|
| **Netlify SPA + Proxy** | `netlify.toml` | Configured | Builds `frontend/` (`npm run build` -> `dist`), proxies `/api/*`, `/health`, `/actuator/health` to `https://farmwise-backend-6do0.onrender.com/:splat`, enforces CSP/HSTS/XFO security headers, falls back to `/index.html` (`200`). |
| **Render Web Service** | `render.yaml` | Configured | Builds from `backend-spring` Dockerfile or Maven JAR (`SPRING_PROFILES_ACTIVE=prod`), healthCheckPath `/actuator/health`. |
| **Spring Boot Profiles** | `application.yml`, `application-prod.yml`, `application-dev.yml`, `application-test.yml` | Verified | `prod` disables Swagger UI (`springdoc.*.enabled=false`), disables demo seeding, enforces strong `JWT_SECRET` & explicit DB URL (`ProductionProfileSecurityTest` verified). |
| **CI Pipeline** | `.github/workflows/ci.yml` | Configured | Runs Maven backend tests and Vite frontend typecheck/test/build. |
| **Environment Template** | `.env.example` | Present | Covers DB, JWT, CORS, weather, AI, market, payment, email, SMS, S3. Will be extended cleanly for Razorpay webhook secret and Crop Doctor provider settings. |

---

## 2. Environment Readiness & Secrets Hygiene

- `.neon` exists in workspace root (ignored/untracked check: **must never be read into docs or committed**).
- `backend-spring` compilation & tests require **JDK 21** (`release 21` in `pom.xml`). Host machine has both JDK 17 (default `JAVA_HOME`) and JDK 21 (`C:\Program Files\Eclipse Adoptium\jdk-21.0.5.11-hotspot`).
- Local `PostgreSQL 18` data directory (`.pgdata/`) and Python `backend/.venv` exist; active runtime tests use isolated H2 in PostgreSQL mode to avoid touching any external/local data during development.

---

## 3. Production Launch Blockers & Prerequisites (Outside Codebase)

Code-complete features operate cleanly in fallback/sandbox modes, while live commercial launch in Telangana will additionally require operator configuration of:
1. **Production `JWT_SECRET`** (≥ 64 random bytes) and **Neon `DATABASE_URL`**.
2. **Payment Gateway Keys** (`PAYMENT_PROVIDER=razorpay`, `PAYMENT_KEY_ID`, `PAYMENT_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET`).
3. **Object Storage Bucket** (Cloudflare R2 / AWS S3 credentials for durable soil PDFs, crop leaf photos, farmer verification docs, and delivery proofs).
4. **SMTP & SMS OTP Provider** (for email verification & phone OTP delivery).
5. **External AI & Mandi Feeds** (optional LLM/Vision key for Crop Doctor & Assistant; Agmarknet/eNAM API credentials for live mandi prices).
