-- V13: Support forced first-login password rotation for bootstrapped administrator accounts

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
