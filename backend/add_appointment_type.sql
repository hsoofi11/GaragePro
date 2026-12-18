-- Adds the appointment type and its fixed fee without changing old totals.
ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS appointment_type VARCHAR(20) NOT NULL DEFAULT 'service';

ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS appointment_type_cost NUMERIC(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE appointments DROP CONSTRAINT IF EXISTS ck_appointment_type;
ALTER TABLE appointments
    ADD CONSTRAINT ck_appointment_type CHECK (appointment_type IN ('mot', 'service'));

ALTER TABLE appointments DROP CONSTRAINT IF EXISTS ck_appointment_type_cost;
ALTER TABLE appointments
    ADD CONSTRAINT ck_appointment_type_cost CHECK (appointment_type_cost >= 0);
