-- FORCE FIX: Convert account_type to VARCHAR and Drop ENUM
-- Run this script to permanently resolve the 500 error.
-- Assumes table name is 'account'. If your table is 'accounts', please update the script.

BEGIN;

-- 1. Drop any default or check constraints on the column (if any)
ALTER TABLE account ALTER COLUMN account_type DROP DEFAULT;

-- 2. Convert the column to VARCHAR(255)
-- We cast to text first to ensure data is preserved
ALTER TABLE account ALTER COLUMN account_type TYPE VARCHAR(255) USING account_type::text;

-- 3. Drop the custom ENUM type
-- This removes the database-level restriction entirely
DROP TYPE IF EXISTS account_type;

COMMIT;
