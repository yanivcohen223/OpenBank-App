-- Migration Script: Convert Account Type from ENUM to VARCHAR
-- Run this script to migrate your database schema safely.
-- It assumes the table name is 'account' (default for Account entity).

BEGIN;

-- 1. Rename the old column to back it up (if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='account' AND column_name='type') THEN
        ALTER TABLE account RENAME COLUMN type TO type_old;
    END IF;
END $$;

-- 2. Create the new VARCHAR column (if it doesn't exist)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='account' AND column_name='account_type') THEN
        ALTER TABLE account ADD COLUMN account_type VARCHAR(255);
    END IF;
END $$;

-- 3. Migrate existing data (Cast ENUM to TEXT)
-- Only if type_old exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='account' AND column_name='type_old') THEN
        UPDATE account SET account_type = CAST(type_old AS TEXT);
    END IF;
END $$;

-- 4. Apply NOT NULL constraint
-- Clean up nulls first (optional: set default or delete)
-- DELETE FROM account WHERE account_type IS NULL; 
ALTER TABLE account ALTER COLUMN account_type SET NOT NULL;

-- 5. Drop the old column (Optional: keep it for backup until verified)
-- ALTER TABLE account DROP COLUMN type_old;

-- 6. Cleanup types (Dangerous / Optional)
-- DROP TYPE IF EXISTS account_type;

COMMIT;
