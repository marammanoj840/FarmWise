-- V12: Wholesale B2B RFQ/Quotations, Recurring Orders, Support Tickets, Disputes, and Telangana Sample Mandi Feed

CREATE TABLE IF NOT EXISTS quotations (
    id UUID PRIMARY KEY,
    quotation_number VARCHAR(48) NOT NULL UNIQUE,
    buyer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    farmer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    business_name VARCHAR(180),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    total_proposed_inr NUMERIC(14, 2) NOT NULL DEFAULT 0,
    total_agreed_inr NUMERIC(14, 2),
    delivery_mode VARCHAR(32) NOT NULL DEFAULT 'FARMWISE_PARTNER',
    delivery_address VARCHAR(500),
    valid_until DATE,
    converted_order_id UUID REFERENCES orders (id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_quotations_buyer ON quotations (buyer_user_id, status);
CREATE INDEX IF NOT EXISTS ix_quotations_farmer ON quotations (farmer_user_id, status);

CREATE TABLE IF NOT EXISTS quotation_items (
    id UUID PRIMARY KEY,
    quotation_id UUID NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    product_name_snapshot VARCHAR(180) NOT NULL,
    unit_snapshot VARCHAR(32) NOT NULL,
    requested_quantity INTEGER NOT NULL CHECK (requested_quantity > 0),
    proposed_unit_price_inr NUMERIC(14, 2) NOT NULL CHECK (proposed_unit_price_inr > 0),
    quoted_unit_price_inr NUMERIC(14, 2),
    line_total_inr NUMERIC(14, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS quotation_messages (
    id UUID PRIMARY KEY,
    quotation_id UUID NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
    sender_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    sender_role VARCHAR(32) NOT NULL,
    offered_total_inr NUMERIC(14, 2),
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS recurring_purchase_orders (
    id UUID PRIMARY KEY,
    buyer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    farmer_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    product_name VARCHAR(180) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit VARCHAR(32) NOT NULL,
    frequency VARCHAR(32) NOT NULL DEFAULT 'MONTHLY',
    next_delivery_date DATE NOT NULL,
    agreed_unit_price_inr NUMERIC(14, 2) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
    id UUID PRIMARY KEY,
    ticket_number VARCHAR(48) NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders (id) ON DELETE SET NULL,
    category VARCHAR(48) NOT NULL,
    priority VARCHAR(24) NOT NULL DEFAULT 'MEDIUM',
    subject VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    admin_response TEXT,
    resolved_by UUID REFERENCES users (id) ON DELETE SET NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY,
    dispute_number VARCHAR(48) NOT NULL UNIQUE,
    order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    seller_order_id UUID REFERENCES seller_orders (id) ON DELETE SET NULL,
    raised_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    reason VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    evidence_url VARCHAR(1000),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    resolution_outcome VARCHAR(60),
    resolution_note TEXT,
    resolved_by UUID REFERENCES users (id) ON DELETE SET NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Seed Telangana sample mandi prices (strictly marked is_sample_data = TRUE)
INSERT INTO market_prices (id, commodity, variety, market_name, district, state, min_price_inr, max_price_inr, modal_price_inr, unit, price_date, data_source, is_sample_data, fetched_at, created_at, updated_at)
VALUES
('44444444-1111-1111-1111-111111110021', 'Rice (Paddy)', 'Sona Masoori (BPT 5204)', 'Enumamula Market Yard', 'Warangal', 'Telangana', 2280.00, 2620.00, 2490.00, 'QUINTAL', DATE '2026-11-28', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110022', 'Cotton', 'Long Staple', 'Warangal Cotton Yard', 'Warangal', 'Telangana', 6950.00, 7580.00, 7310.00, 'QUINTAL', DATE '2026-11-28', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110023', 'Turmeric', 'Nizamabad Bulb & Finger', 'Nizamabad Agricultural Market', 'Nizamabad', 'Telangana', 11200.00, 13400.00, 12150.00, 'QUINTAL', DATE '2026-11-28', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110024', 'Dry Chillies', 'Teja Variety', 'Khammam Market Yard', 'Khammam', 'Telangana', 13800.00, 16900.00, 15200.00, 'QUINTAL', DATE '2026-11-28', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110025', 'Maize', 'Yellow Hybrid', 'Karimnagar Market Yard', 'Karimnagar', 'Telangana', 2140.00, 2360.00, 2245.00, 'QUINTAL', DATE '2026-11-28', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110026', 'Tomato', 'Local Deshi', 'Bowenpally Market Yard', 'Hyderabad', 'Telangana', 1650.00, 2400.00, 1980.00, 'QUINTAL', DATE '2026-11-29', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110027', 'Red Gram (Tur / Arhar)', 'Telangana Red', 'Tandur Market Yard', 'Vikarabad', 'Telangana', 7150.00, 7890.00, 7560.00, 'QUINTAL', DATE '2026-11-29', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('44444444-1111-1111-1111-111111110028', 'Groundnut', 'TMV-2', 'Gadwal Market Yard', 'Jogulamba Gadwal', 'Telangana', 6350.00, 7120.00, 6790.00, 'QUINTAL', DATE '2026-11-29', 'SAMPLE_TELANGANA_AGMARKNET', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO system_settings (id, setting_key, setting_value, description, created_at, updated_at)
SELECT '55555555-1111-1111-1111-111111110004', 'platform_commission_pct', '5.0', 'Transparent marketplace platform commission percentage on eligible completed sales', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM system_settings WHERE setting_key = 'platform_commission_pct');

INSERT INTO system_settings (id, setting_key, setting_value, description, created_at, updated_at)
SELECT '55555555-1111-1111-1111-111111110005', 'primary_launch_region', 'Telangana, India', 'Primary initial target market region', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM system_settings WHERE setting_key = 'primary_launch_region');
