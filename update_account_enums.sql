-- Execute this script in your PostgreSQL database (banking_db)
-- Command: psql -h localhost -U postgres -d banking_db -f update_account_enums.sql

DO $$
BEGIN
    ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'INVESTMENT';
    ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'FOREIGN_CURRENCY';
    ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'SHARED';
    ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'BUSINESS';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
