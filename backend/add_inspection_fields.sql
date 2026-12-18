ALTER TABLE inspections
ADD COLUMN IF NOT EXISTS result VARCHAR(20) NOT NULL DEFAULT 'passed';

ALTER TABLE inspections
ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE inspections
DROP CONSTRAINT IF EXISTS ck_inspection_tyre_wear;

ALTER TABLE inspections
ADD CONSTRAINT ck_inspection_tyre_wear
CHECK (tyre_wear >= 0 AND tyre_wear <= 100);

ALTER TABLE inspections
DROP CONSTRAINT IF EXISTS ck_inspection_brake_wear;

ALTER TABLE inspections
ADD CONSTRAINT ck_inspection_brake_wear
CHECK (brake_pad_wear >= 0 AND brake_pad_wear <= 100);

ALTER TABLE inspections
DROP CONSTRAINT IF EXISTS ck_inspection_result;

ALTER TABLE inspections
ADD CONSTRAINT ck_inspection_result
CHECK (result IN ('passed', 'advisory', 'failed'));
