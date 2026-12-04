-- V9: Extended RBAC roles, permissions, addresses, farmer storefronts, business & delivery profiles

INSERT INTO roles (id, name, description, created_at, updated_at)
SELECT '11111111-1111-1111-1111-111111111107', 'SUPER_ADMIN', 'Super administrator with full platform configuration, role permissions, and governance authority', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'SUPER_ADMIN');

INSERT INTO roles (id, name, description, created_at, updated_at)
SELECT '11111111-1111-1111-1111-111111111108', 'WHOLESALE_BUYER', 'Commercial bulk buyer submitting RFQs, negotiating quotations, and managing purchase orders', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'WHOLESALE_BUYER');

INSERT INTO roles (id, name, description, created_at, updated_at)
SELECT '11111111-1111-1111-1111-111111111109', 'DELIVERY_PARTNER', 'FarmWise logistics partner handling pickup, transit updates, and proof-of-delivery capture', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'DELIVERY_PARTNER');

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE farm_locations ADD COLUMN IF NOT EXISTS mandal VARCHAR(120);

ALTER TABLE soil_records ADD COLUMN IF NOT EXISTS ec_ds_m DOUBLE PRECISION;

CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY,
    code VARCHAR(80) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id UUID NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions (id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

INSERT INTO permissions (id, code, description, created_at, updated_at)
VALUES
('12111111-1111-1111-1111-111111110001', 'PLATFORM_SETTINGS_WRITE', 'Modify critical platform settings and fees', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110002', 'ROLE_PERMISSIONS_MANAGE', 'Manage admin roles and granular permissions', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110003', 'USER_VERIFY_MODERATE', 'Verify farmers, experts, suppliers, delivery partners, and moderate listings', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110004', 'FINANCE_PAYOUT_SETTLE', 'Approve farmer payouts, commissions, and refunds', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110005', 'LOGISTICS_ASSIGN', 'Manage delivery zones and partner assignments', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110006', 'FARM_AI_ACCESS', 'Run crop recommendations, soil intelligence, and AI Crop Doctor', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110007', 'MARKET_DIRECT_SELL', 'Manage farmer storefront and direct marketplace listings', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110008', 'WHOLESALE_RFQ_TRADE', 'Create RFQs, negotiate quotations, and place bulk orders', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('12111111-1111-1111-1111-111111110009', 'DELIVERY_EXECUTE', 'Accept delivery assignments and upload proof of delivery', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS addresses (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    label VARCHAR(60) NOT NULL DEFAULT 'Primary',
    recipient_name VARCHAR(120) NOT NULL,
    phone VARCHAR(32) NOT NULL,
    address_line VARCHAR(255) NOT NULL,
    village_or_mandal VARCHAR(120),
    district VARCHAR(120) NOT NULL,
    state VARCHAR(120) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) NOT NULL DEFAULT 'India',
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_addresses_user ON addresses (user_id);

CREATE TABLE IF NOT EXISTS farmer_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    farm_brand_name VARCHAR(160) NOT NULL,
    storefront_slug VARCHAR(180) NOT NULL UNIQUE,
    tagline VARCHAR(240),
    bio TEXT,
    village VARCHAR(120),
    mandal VARCHAR(120),
    district VARCHAR(120),
    state VARCHAR(120) NOT NULL DEFAULT 'Telangana',
    farming_practices VARCHAR(255),
    banner_image_url VARCHAR(500),
    verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    verified_by UUID REFERENCES users (id) ON DELETE SET NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    verification_notes VARCHAR(500),
    verification_document_url VARCHAR(500),
    organic_certified BOOLEAN NOT NULL DEFAULT FALSE,
    supports_farmer_delivery BOOLEAN NOT NULL DEFAULT TRUE,
    supports_farmgate_pickup BOOLEAN NOT NULL DEFAULT TRUE,
    avg_rating DOUBLE PRECISION NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_farmer_profiles_verified ON farmer_profiles (verification_status, state, district);

CREATE TABLE IF NOT EXISTS business_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    business_name VARCHAR(180) NOT NULL,
    business_type VARCHAR(60) NOT NULL DEFAULT 'WHOLESALER',
    gstin VARCHAR(32),
    fssai_license VARCHAR(40),
    contact_person VARCHAR(120),
    city VARCHAR(120),
    district VARCHAR(120),
    state VARCHAR(120) NOT NULL DEFAULT 'Telangana',
    verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_partner_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    vehicle_type VARCHAR(60) NOT NULL DEFAULT 'MINI_TRUCK',
    vehicle_number VARCHAR(40),
    service_districts VARCHAR(500) NOT NULL DEFAULT 'Hyderabad, Warangal, Karimnagar',
    city VARCHAR(120),
    state VARCHAR(120) NOT NULL DEFAULT 'Telangana',
    verification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    completed_deliveries INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
