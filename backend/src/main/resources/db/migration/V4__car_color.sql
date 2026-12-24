ALTER TABLE vehicles ADD COLUMN color VARCHAR(20);
-- positions saved for the old sample tickets would collide with real ticket numbers
DELETE FROM board_placements;
