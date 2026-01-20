-- Ensure account table exists (optional, mostly for safety if executed blindly)
-- Drop the check constraint that might have been created by previous enum mappings
-- Drop the check constraint that might have been created by previous enum mappings
ALTER TABLE account DROP CONSTRAINT IF EXISTS account_type_check;

-- Ensure currency column exists
ALTER TABLE account ADD COLUMN IF NOT EXISTS currency VARCHAR(255) DEFAULT 'USD';

ALTER TABLE card DROP CONSTRAINT IF EXISTS card_type_check;
ALTER TABLE card DROP CONSTRAINT IF EXISTS card_status_check;

-- Ensure bank_transactions table has card_id
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS card_id BIGINT;
