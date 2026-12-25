CREATE TABLE shop_services (
    shop_id  BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name     VARCHAR(200) NOT NULL,
    price    NUMERIC(8,2) NOT NULL CHECK (price >= 0),
    labor    NUMERIC(8,2) NOT NULL CHECK (labor >= 0),
    PRIMARY KEY (shop_id, position)
);
-- existing shops keep the services from the old temporary list
INSERT INTO shop_services (shop_id, position, name, price, labor)
SELECT s.id, d.position, d.name, d.price, 0 FROM shops s CROSS JOIN (VALUES
    (0, 'Mount and balance (4 tires)', 100), (1, 'Tire rotation', 25), (2, 'Flat repair', 30),
    (3, 'Wheel alignment', 100), (4, 'TPMS sensor replacement', 75)) AS d(position, name, price);
