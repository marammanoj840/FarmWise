-- V11: Direct Farmer-to-Buyer E-Commerce, Split Seller Orders, Payment Ledger, Commissions, Payouts, Delivery Logistics

INSERT INTO product_categories (id, name, slug, description, icon_name, is_active, created_at, updated_at)
SELECT '33333333-1111-1111-1111-111111110008', 'Fresh Vegetables', 'fresh-vegetables', 'Farm-fresh seasonal vegetables direct from Telangana & Indian growers', 'Carrot', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE slug = 'fresh-vegetables');

INSERT INTO product_categories (id, name, slug, description, icon_name, is_active, created_at, updated_at)
SELECT '33333333-1111-1111-1111-111111110009', 'Grains & Millets', 'grains-millets', 'Paddy, rice, wheat, maize, jowar, bajra, and millets directly from farms', 'Wheat', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE slug = 'grains-millets');

INSERT INTO product_categories (id, name, slug, description, icon_name, is_active, created_at, updated_at)
SELECT '33333333-1111-1111-1111-111111110010', 'Pulses & Oilseeds', 'pulses-oilseeds', 'Red gram, Bengal gram, green gram, groundnut, and soybean lots', 'Bean', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE slug = 'pulses-oilseeds');

INSERT INTO product_categories (id, name, slug, description, icon_name, is_active, created_at, updated_at)
SELECT '33333333-1111-1111-1111-111111110011', 'Spices & Turmeric', 'spices-turmeric', 'Dry chillies, turmeric, coriander, and regional Telangana spices', 'Flame', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE slug = 'spices-turmeric');

INSERT INTO product_categories (id, name, slug, description, icon_name, is_active, created_at, updated_at)
SELECT '33333333-1111-1111-1111-111111110012', 'Fruits & Organics', 'fruits-organics', 'Mangoes, bananas, citrus, and verified chemical-free harvest produce', 'Apple', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM product_categories WHERE slug = 'fruits-organics');

-- Expand products cleanly for unified Supplier + Farmer Direct catalog
ALTER TABLE products ALTER COLUMN supplier_id DROP NOT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_type VARCHAR(24) NOT NULL DEFAULT 'SUPPLIER';
ALTER TABLE products ADD COLUMN IF NOT EXISTS farmer_id UUID REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS farm_id UUID REFERENCES farms (id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_price_inr NUMERIC(14, 2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS min_order_qty INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS harvest_date DATE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS expected_availability_date DATE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS delivery_options VARCHAR(160) NOT NULL DEFAULT 'FARMER_MANAGED,FARMWISE_PARTNER,CUSTOMER_PICKUP';
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_organic_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS quality_grade VARCHAR(64);
ALTER TABLE products ADD COLUMN IF NOT EXISTS district VARCHAR(120);
ALTER TABLE products ADD COLUMN IF NOT EXISTS state VARCHAR(120);
ALTER TABLE products ADD COLUMN IF NOT EXISTS avg_rating DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS ix_products_farmer ON products (farmer_id, seller_type);
CREATE INDEX IF NOT EXISTS ix_products_location ON products (state, district);

CREATE TABLE IF NOT EXISTS product_images (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    file_id UUID,
    image_url VARCHAR(1000) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS wishlists (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_wishlist_user_product UNIQUE (user_id, product_id)
);

-- Expand orders & order_items for multi-seller order splitting & full lifecycle
ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_mode VARCHAR(32) NOT NULL DEFAULT 'FARMWISE_PARTNER';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal_inr NUMERIC(14, 2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee_inr NUMERIC(14, 2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tax_inr NUMERIC(14, 2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_inr NUMERIC(14, 2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS seller_orders (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    seller_order_number VARCHAR(48) NOT NULL UNIQUE,
    seller_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    seller_type VARCHAR(24) NOT NULL,
    supplier_id UUID REFERENCES suppliers (id) ON DELETE SET NULL,
    subtotal_inr NUMERIC(14, 2) NOT NULL,
    commission_rate_pct NUMERIC(6, 2) NOT NULL DEFAULT 5.00,
    commission_amount_inr NUMERIC(14, 2) NOT NULL DEFAULT 0,
    net_seller_amount_inr NUMERIC(14, 2) NOT NULL,
    delivery_mode VARCHAR(32) NOT NULL DEFAULT 'FARMWISE_PARTNER',
    status VARCHAR(32) NOT NULL DEFAULT 'PAYMENT_PENDING',
    tracking_note VARCHAR(500),
    accepted_at TIMESTAMP WITH TIME ZONE,
    dispatched_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_seller_orders_order ON seller_orders (order_id);
CREATE INDEX IF NOT EXISTS ix_seller_orders_seller ON seller_orders (seller_user_id, status);

ALTER TABLE order_items ALTER COLUMN supplier_id DROP NOT NULL;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS seller_order_id UUID REFERENCES seller_orders (id) ON DELETE SET NULL;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS seller_user_id UUID;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS seller_type VARCHAR(24) NOT NULL DEFAULT 'SUPPLIER';

CREATE TABLE IF NOT EXISTS order_status_history (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    seller_order_id UUID REFERENCES seller_orders (id) ON DELETE CASCADE,
    from_status VARCHAR(40),
    to_status VARCHAR(40) NOT NULL,
    changed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    reason VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_order_status_history_order ON order_status_history (order_id, created_at);

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    idempotency_key VARCHAR(120) UNIQUE,
    provider VARCHAR(48) NOT NULL,
    provider_order_id VARCHAR(140),
    provider_payment_id VARCHAR(140),
    amount_inr NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    status VARCHAR(32) NOT NULL,
    signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
    webhook_event_id VARCHAR(140),
    status_note VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_payments_order ON payments (order_id);

CREATE TABLE IF NOT EXISTS refunds (
    id UUID PRIMARY KEY,
    payment_id UUID REFERENCES payments (id) ON DELETE SET NULL,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    seller_order_id UUID REFERENCES seller_orders (id) ON DELETE SET NULL,
    amount_inr NUMERIC(14, 2) NOT NULL CHECK (amount_inr > 0),
    reason VARCHAR(500) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    provider_refund_id VARCHAR(140),
    processed_by UUID REFERENCES users (id) ON DELETE SET NULL,
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS farmer_payouts (
    id UUID PRIMARY KEY,
    seller_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    payout_reference VARCHAR(64) NOT NULL UNIQUE,
    amount_inr NUMERIC(14, 2) NOT NULL CHECK (amount_inr > 0),
    payout_method VARCHAR(48) NOT NULL DEFAULT 'BANK_TRANSFER',
    status VARCHAR(32) NOT NULL DEFAULT 'INITIATED',
    processed_by UUID REFERENCES users (id) ON DELETE SET NULL,
    processed_at TIMESTAMP WITH TIME ZONE,
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS farmer_earnings (
    id UUID PRIMARY KEY,
    seller_user_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    seller_order_id UUID NOT NULL UNIQUE REFERENCES seller_orders (id) ON DELETE CASCADE,
    gross_amount_inr NUMERIC(14, 2) NOT NULL,
    commission_rate_pct NUMERIC(6, 2) NOT NULL,
    commission_amount_inr NUMERIC(14, 2) NOT NULL,
    refund_adjustment_inr NUMERIC(14, 2) NOT NULL DEFAULT 0,
    net_payable_inr NUMERIC(14, 2) NOT NULL,
    settlement_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_SETTLEMENT',
    payout_id UUID REFERENCES farmer_payouts (id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_farmer_earnings_seller ON farmer_earnings (seller_user_id, settlement_status);

CREATE TABLE IF NOT EXISTS commissions (
    id UUID PRIMARY KEY,
    seller_order_id UUID NOT NULL UNIQUE REFERENCES seller_orders (id) ON DELETE CASCADE,
    gross_amount_inr NUMERIC(14, 2) NOT NULL,
    commission_rate_pct NUMERIC(6, 2) NOT NULL,
    commission_amount_inr NUMERIC(14, 2) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'RECORDED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_zones (
    id UUID PRIMARY KEY,
    zone_name VARCHAR(120) NOT NULL,
    district VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL DEFAULT 'Telangana',
    base_fee_inr NUMERIC(12, 2) NOT NULL DEFAULT 49.00,
    estimated_hours INTEGER NOT NULL DEFAULT 24,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

INSERT INTO delivery_zones (id, zone_name, district, state, base_fee_inr, estimated_hours, is_active, created_at, updated_at)
VALUES
('61111111-1111-1111-1111-111111110001', 'Hyderabad & Rangareddy Metro Corridor', 'Hyderabad', 'Telangana', 49.00, 18, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('61111111-1111-1111-1111-111111110002', 'Warangal - Hanamkonda Hub', 'Warangal', 'Telangana', 59.00, 24, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('61111111-1111-1111-1111-111111110003', 'Karimnagar - Jagtial Agri Belt', 'Karimnagar', 'Telangana', 59.00, 24, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('61111111-1111-1111-1111-111111110004', 'Nizamabad - Kamareddy Spice Corridor', 'Nizamabad', 'Telangana', 69.00, 30, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('61111111-1111-1111-1111-111111110005', 'Khammam - Suryapet Basin', 'Khammam', 'Telangana', 69.00, 30, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS delivery_assignments (
    id UUID PRIMARY KEY,
    seller_order_id UUID NOT NULL REFERENCES seller_orders (id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    delivery_partner_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    delivery_mode VARCHAR(32) NOT NULL DEFAULT 'FARMWISE_PARTNER',
    pickup_address VARCHAR(500) NOT NULL,
    drop_address VARCHAR(500) NOT NULL,
    district VARCHAR(120),
    state VARCHAR(120),
    status VARCHAR(32) NOT NULL DEFAULT 'ASSIGNED',
    scheduled_pickup_at TIMESTAMP WITH TIME ZONE,
    picked_up_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    recipient_confirmation_code VARCHAR(16),
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_delivery_assignments_partner ON delivery_assignments (delivery_partner_user_id, status);

CREATE TABLE IF NOT EXISTS delivery_status_history (
    id UUID PRIMARY KEY,
    assignment_id UUID NOT NULL REFERENCES delivery_assignments (id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL,
    updated_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_proofs (
    id UUID PRIMARY KEY,
    assignment_id UUID NOT NULL REFERENCES delivery_assignments (id) ON DELETE CASCADE,
    uploaded_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    file_id UUID,
    image_url VARCHAR(1000) NOT NULL,
    receiver_name VARCHAR(120),
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
