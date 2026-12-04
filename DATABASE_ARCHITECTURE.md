# FarmWise Database Architecture

**Engine:** PostgreSQL (Neon Serverless / PostgreSQL 18) & H2 PostgreSQL Mode (Integration Tests)  
**ORM Strategy:** Spring Data JPA (`hibernate.ddl-auto: validate`) — Flyway is the single source of truth for DDL.  
**Current Schema Version:** `V8` (`backend-spring/src/main/resources/db/migration/V1__...` to `V8__...`)

---

## 1. Existing Schema Inventory (`V1`–`V8`)

| Migration | Tables Created | Purpose |
|---|---|---|
| `V1__init_foundation.sql` | Extensions (`pgcrypto` noted; UUID PKs generated cleanly) & base structure | Foundation |
| `V2__auth_and_user_management.sql` | `roles`, `users`, `user_roles`, `user_profiles`, `refresh_tokens`, `email_verification_tokens`, `password_reset_tokens` | Auth & user accounts |
| `V3__farms_crops_cultivation_soil.sql` | `farms`, `farm_locations`, `crops`, `crop_varieties`, `farm_crops`, `cultivation_activities`, `cultivation_tasks`, `soil_records`, `crop_observations`, `crop_knowledge_base` | Core farm & soil records |
| `V4__inventory_finance_weather_assistant.sql` | `inventory_items`, `inventory_transactions`, `expenses`, `income`, `weather_records`, `assistant_conversations`, `assistant_messages` | Farm operations & AI chat |
| `V5__marketplace_orders_produce_market_prices.sql` | `product_categories`, `suppliers`, `products`, `carts`, `cart_items`, `orders`, `order_items`, `buyers`, `produce_listings`, `produce_inquiries`, `market_prices` | Supplier marketplace, produce board, mandi prices |
| `V6__experts_notifications_admin_reference.sql` | `experts`, `consultation_requests`, `appointments`, `reviews`, `notifications`, `notification_preferences`, `audit_logs`, `contact_inquiries`, `system_settings` | Experts, notifications, governance |
| `V7__seed_reference_catalogs.sql` | *(Data seed)* | 10 crops, 7 varieties, 5 KB entries, 7 product categories, 12 sample mandi prices, 3 settings |
| `V8__file_storage.sql` | `file_objects` | Upload metadata & S3 key linkage |

---

## 2. Critical Entity & Constraint Observations from Audit

1. **Cross-DB Flyway Compatibility**: Production runs on PostgreSQL (Neon) while automated CI tests run on H2 in PostgreSQL mode (`jdbc:h2:mem:farmwise_test;MODE=PostgreSQL`). All migrations (`V9+`) must avoid Postgres-only DDL syntax unavailable in H2 (such as partial index `WHERE` clauses or custom PL/pgSQL functions without H2 guards) unless tested against both.
2. **`products.supplier_id` Non-Null Constraint in `V5`**: Currently `products.supplier_id` is `UUID NOT NULL REFERENCES suppliers(id)`. To support **Farmer Direct Products** seamlessly without breaking existing supplier products or deleting `V5`, `V9` will:
   - Alter `products` (`ALTER COLUMN supplier_id DROP NOT NULL`), add `farmer_id UUID REFERENCES users(id)`, `seller_type VARCHAR(24) NOT NULL DEFAULT 'SUPPLIER'`, `wholesale_price_inr`, `min_order_qty`, `harvest_date`, `expected_availability_date`, `delivery_options`, `is_organic_verified`, `quality_grade`, `district`, `state`, `farm_id`.
   - Alter `order_items` (`ALTER COLUMN supplier_id DROP NOT NULL`), add `seller_order_id UUID`, `seller_user_id UUID`, `seller_type VARCHAR(24)`.
3. **`reviews` Target Support**: `reviews` in `V6` already uses generic `(target_type, target_id)` columns, making it cleanly reusable for `EXPERT`, `PRODUCT`, and `FARMER` reviews without breaking existing reviews.

---

## 3. Target Schema Additions (`V9`–`V14` Planned)

### A. Roles, Permissions & Extended Profiles
- Seed `SUPER_ADMIN`, `WHOLESALE_BUYER`, `DELIVERY_PARTNER` into `roles`.
- `permissions` (`id`, `code`, `description`) & `role_permissions` (`role_id`, `permission_id`).
- `addresses` (`id`, `user_id`, `label`, `recipient_name`, `phone`, `address_line`, `village_or_mandal`, `district`, `state`, `postal_code`, `country`, `latitude`, `longitude`, `is_default`).
- `farmer_profiles` (`id`, `user_id`, `farm_brand_name`, `storefront_slug`, `district`, `mandal`, `village`, `state`, `bio`, `verification_status`, `verified_by`, `verified_at`, `verification_notes`, `document_file_id`, `organic_certified`, `avg_rating`, `review_count`).
- `business_profiles` (`id`, `user_id`, `business_name`, `business_type`, `gstin`, `fssai_license`, `city`, `district`, `state`, `verification_status`).
- `delivery_partner_profiles` (`id`, `user_id`, `vehicle_type`, `vehicle_number`, `service_districts`, `city`, `state`, `verification_status`, `is_available`, `total_deliveries`).

### B. FarmWise AI & Agronomic Operations
- `crop_agronomy_profiles` (reference seasonal suitability for Telangana & Pan-India: `crop_name`, `crop_id`, `states`, `soil_types`, `ph_min/max`, `n_min/max`, `p_min/max`, `k_min/max`, `temp_min/max`, `rainfall_min/max`, `water_need`, `seasons`, `sowing_window`, `duration_days`, `cost_per_acre_min/max`, `yield_per_acre_min/max`, `yield_unit`, `price_reference_per_unit`, `risk_notes`, `nutrient_plan`).
- `crop_recommendations` (saved farmer request inputs: location, farm specs, soil NPK/pH/EC/OC, water, season, budget/risk + weather snapshot & `assumptions_json`, `missing_data_notes`, `data_sources_json`).
- `recommendation_items` (`recommendation_id`, `rank_order`, `crop_name`, `suitability_score`, `soil_match_score`, `climate_match_score`, `water_match_score`, `economic_score`, `explanation`, `sowing_window`, `duration_days`, `water_requirement`, `nutrient_requirements`, `est_yield_min/max`, `est_cost_min/max`, `indicative_price_inr`, `est_revenue_min/max`, `est_profit_min/max`, `major_risks`, `limitations`).
- `crop_diagnoses` (`id`, `farmer_id`, `farm_id`, `farm_crop_id`, `crop_name`, `image_file_id`, `image_url`, `symptoms_note`, `provider_name`, `model_version`, `ai_configured`, `diagnosis_status`, `predicted_issue`, `confidence_score`, `severity`, `explanation`, `safe_guidance`, `chemical_warning`, `disclaimer`).
- `crop_calendars` (`id`, `farmer_id`, `farm_id`, `crop_name`, `season`, `sowing_start`, `sowing_end`, `harvest_start`, `harvest_end`, `milestones_json`, `status`, `notes`).
- `farm_labor_records` (`id`, `farmer_id`, `farm_id`, `farm_crop_id`, `work_date`, `task_type`, `worker_count`, `hours_worked`, `wage_total_inr`, `notes`).

### C. Direct Marketplace, Split Orders, Payments, Commissions & Logistics
- `product_images` (`id`, `product_id`, `file_id`, `image_url`, `sort_order`, `is_primary`).
- `wishlists` (`id`, `user_id`, `product_id`, UNIQUE `(user_id, product_id)`).
- `seller_orders` (`id`, `order_id`, `seller_order_number`, `seller_user_id`, `seller_type`, `supplier_id`, `subtotal_inr`, `commission_rate_pct`, `commission_amount_inr`, `net_seller_amount_inr`, `delivery_mode`, `status`, `tracking_note`).
- `order_status_history` (`id`, `order_id`, `seller_order_id`, `from_status`, `to_status`, `changed_by_user_id`, `reason`, `created_at`).
- `payments` (`id`, `order_id`, `idempotency_key`, `provider`, `provider_order_id`, `provider_payment_id`, `amount_inr`, `currency`, `status`, `signature_verified`, `raw_status_note`).
- `refunds` (`id`, `payment_id`, `order_id`, `seller_order_id`, `amount_inr`, `reason`, `status`, `provider_refund_id`, `processed_by`).
- `commissions` (`id`, `seller_order_id`, `gross_amount_inr`, `commission_rate_pct`, `commission_amount_inr`, `status`).
- `farmer_earnings` (`id`, `farmer_user_id`, `seller_order_id`, `gross_amount_inr`, `commission_inr`, `refund_deduction_inr`, `net_payable_inr`, `settlement_status`, `payout_id`).
- `farmer_payouts` (`id`, `farmer_user_id`, `payout_reference`, `amount_inr`, `payout_method`, `status`, `processed_by`, `processed_at`, `notes`).
- `delivery_zones`, `delivery_assignments`, `delivery_status_history`, `delivery_proofs`.

### D. Wholesale B2B & Support
- `quotations`, `quotation_items`, `quotation_messages`, `recurring_purchase_orders`.
- `support_tickets`, `disputes`.
