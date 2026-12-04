# FarmWise API Documentation

**Base URL:** `/api/v1` (OpenAPI Swagger enabled at `/swagger-ui.html` in non-prod profiles)  
**Auth Scheme:** `Authorization: Bearer <JWT>` (HS256 access token; SHA-256 rotated refresh token)

---

## 1. Existing Implemented Endpoints (Verified Active)

### Health & Public
- `GET /`, `/health`, `/api/v1/health` — Database connectivity & basic service health
- `GET /api/v1/public/**`, `POST /api/v1/public/contact` — Public info & contact inquiry submission
- `GET /api/v1/storage/status` — Storage configuration state

### Auth & User (`/api/v1/auth`, `/api/v1/users`)
- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`
- `GET /users/me`, `PUT /users/me`, `POST /users/me/change-password`

### Farms, Crops, Cultivation, Soil, Inventory, Finance (`/api/v1/...`)
- `GET|POST /farms`, `GET|PUT|DELETE /farms/{id}`, `GET /farmer/dashboard`
- `GET /crops/catalog`, `GET /crops/catalog/{cropId}/varieties`, `GET|POST /crops`, `GET|PUT|DELETE /crops/{id}`
- `GET|POST /cultivation/activities`, `GET|POST /cultivation/tasks`, `PATCH|DELETE /cultivation/tasks/{id}`
- `GET|POST|DELETE /soil/records`, `GET|POST /soil/observations`, `GET /soil/knowledge`, `GET /soil/knowledge/suitability`
- `GET|POST|DELETE /inventory`, `POST /inventory/{id}/adjust`
- `GET|POST|DELETE /finance/expenses`, `GET|POST|DELETE /finance/income`, `GET /finance/summary`, `GET /finance/export`

### Weather, Assistant, Market Prices, Experts, Notifications, Storage
- `GET /weather/lookup`, `GET /weather/farms/{farmId}`, `GET /weather/farms/{farmId}/history`
- `GET|POST /assistant/conversations`, `GET /assistant/conversations/{id}/messages`, `POST /assistant/chat`
- `GET /market-prices`
- `GET /experts`, `GET /experts/{id}`, `GET|PUT /experts/profile`, `POST /experts/{id}/reviews`, `GET|POST /consultations`, `POST /consultations/{id}/respond`, `GET|POST /appointments`
- `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/{id}/read`, `POST /notifications/read-all`, `GET|PUT /notifications/preferences`
- `POST /storage/upload`, `GET /storage/my-files`, `GET|DELETE /storage/{fileId}`

### Marketplace & Admin (Existing)
- `GET /marketplace/categories`
- `GET /products`, `GET /products/{id}`
- `GET|PUT /supplier/profile`, `GET|POST /supplier/products`, `PUT /supplier/products/{id}`, `GET /supplier/order-items`, `PATCH /supplier/order-items/{id}/status`
- `GET /cart`, `POST /cart/items`, `PUT|DELETE /cart/items/{itemId}`, `POST /checkout`
- `GET /orders`, `GET /orders/{id}`
- `GET|POST|PUT|DELETE /produce`, `GET /produce/{id}`, `GET /produce/my`, `POST /produce/{id}/inquiries`, `GET /produce/{id}/inquiries`, `GET /produce/inquiries/my`, `POST /produce/inquiries/{id}/reply`
- `GET|PATCH /admin/**` (`stats`, `users`, `experts`, `suppliers`, `products`, `produce`, `audit-logs`, `contact-inquiries`, `notifications`, `settings`, `system-health`)

---

## 2. Target API Additions (Phases 1–8)

### Accounts, Addresses & Verification (`/api/v1/users`, `/api/v1/farmer-profile`)
- `GET|POST|PUT|DELETE /users/me/addresses`
- `GET /users/me/sessions`, `POST /users/me/sessions/revoke-all`, `POST /users/me/deactivate`
- `POST /users/me/phone/send-otp`, `POST /users/me/phone/verify-otp`
- `GET|PUT /farmer/profile` (storefront slug, bio, Telangana mandal/district, verification document submission)
- `GET /public/farmers`, `GET /public/farmers/{slugOrId}` (Public Verified Farmer Storefront — strict PII exclusion)

### Engine 1: FarmWise AI (`/api/v1/recommendations`, `/api/v1/diagnosis`, `/api/v1/calendar`)
- `POST /recommendations` — Generate & save Top-5 Crop Recommendation analysis
- `GET /recommendations`, `GET /recommendations/{id}`, `DELETE /recommendations/{id}`
- `GET /recommendations/{id}/export` (PDF / CSV download)
- `GET /recommendations/compare?ids=...`
- `POST /soil/records/{id}/analyze` & `GET /soil/compare?id1=...&id2=...`
- `POST /diagnosis` — Upload/attach leaf/crop photo & run `DiseaseDetectionProvider`
- `GET /diagnosis`, `GET /diagnosis/{id}`
- `GET|POST|PUT|DELETE /calendar`, `GET|POST /cultivation/labor`

### Engine 2: Direct Marketplace, Cart, Payments, Logistics, Wholesale, Support
- `POST|PUT|PATCH|DELETE /farmer/products`, `GET /farmer/products` — Farmer direct storefront product listings (retail + wholesale pricing, MOQ, harvest date)
- `GET /products` *(expanded filters: `sellerType`, `state`, `district`, `minPrice`, `maxPrice`, `organicOnly`, `wholesaleOnly`, `minRating`, `sortBy`)* & `GET /products/compare?ids=...`
- `GET|POST|DELETE /wishlists/{productId}`
- `POST /products/{id}/reviews`, `GET /products/{id}/reviews`, `POST /farmers/{farmerId}/reviews`
- `POST /checkout` *(updated: split multi-seller `seller_orders`, delivery model selection, idempotency key, payment order creation)*
- `POST /payments/verify` — Server-side payment signature verification
- `POST /payments/webhook` — Provider webhook with HMAC-SHA256 verification
- `GET /farmer/orders`, `PATCH /farmer/seller-orders/{sellerOrderId}/status`
- `POST /orders/{orderId}/cancel`, `POST /orders/{orderId}/disputes`
- `GET /farmer/earnings`, `GET /farmer/payouts`
- `GET /deliveries/zones`, `GET /deliveries/my-assignments`, `PATCH /deliveries/assignments/{id}/status`, `POST /deliveries/assignments/{id}/proof`
- `GET /wholesale/products`, `GET|POST /quotations`, `POST /quotations/{id}/messages`, `POST /quotations/{id}/accept`, `GET /quotations/{id}/invoice`, `GET|POST /wholesale/recurring`
- `GET|POST /support/tickets`, `POST /disputes/{id}/resolve`
- `PATCH /admin/farmers/{farmerId}/verify`, `GET /admin/orders`, `POST /admin/payouts`, `POST /admin/refunds`, `POST /admin/deliveries/assign`
