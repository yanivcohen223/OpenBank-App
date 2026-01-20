-- Migration for Card Type column length
ALTER TABLE card ALTER COLUMN type TYPE VARCHAR(50);
