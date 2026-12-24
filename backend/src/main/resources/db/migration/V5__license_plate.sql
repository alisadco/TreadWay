ALTER TABLE vehicles ADD COLUMN plate VARCHAR(10);
ALTER TABLE vehicles ADD COLUMN plate_state VARCHAR(2);
CREATE INDEX vehicles_plate_idx ON vehicles (shop_id, plate_state, plate);
