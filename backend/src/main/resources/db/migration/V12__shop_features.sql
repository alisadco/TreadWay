-- Services, inventory, stock, tax, messaging and shop profile

-- changes to existing tables
ALTER TABLE shops
    ADD COLUMN address   VARCHAR(200),
    ADD COLUMN logo      TEXT,
    ADD COLUMN tax_rate  NUMERIC(6,3) NOT NULL DEFAULT 0,
    ADD COLUMN tax_labor BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE customers
    ADD COLUMN sms_consent BOOLEAN NOT NULL DEFAULT false;

-- price is what the customer pays; extra records the base price, discount or surcharge, and tax
ALTER TABLE ticket_services
    ADD COLUMN items JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(items) = 'array'),
    ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';

-- canned services
CREATE TABLE shop_services (
    shop_id  BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name     VARCHAR(200) NOT NULL,
    items    JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(items) = 'array'),
    PRIMARY KEY (shop_id, position)
);

-- existing shops start with a few common services
INSERT INTO shop_services (shop_id, position, name, items)
SELECT s.id, d.position, d.name,
       jsonb_build_array(jsonb_build_object('kind', 'misc', 'name', d.name, 'qty', 1, 'price', d.price))
FROM shops s CROSS JOIN (VALUES
    (0, 'Mount and balance (4 tires)', 100), (1, 'Tire rotation', 25), (2, 'Flat repair', 30),
    (3, 'Wheel alignment', 100), (4, 'TPMS sensor replacement', 75)) AS d(position, name, price);

-- inventory
CREATE TABLE inventory (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id  BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name     VARCHAR(200) NOT NULL,
    price    NUMERIC(8,2) NOT NULL CHECK (price >= 0),
    cost     NUMERIC(8,2) NOT NULL CHECK (cost >= 0),
    quantity NUMERIC(10,2) NOT NULL,
    min_qty  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (min_qty >= 0),
    max_qty  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (max_qty >= 0)
);

CREATE TABLE stock_used (
    ticket_id BIGINT NOT NULL,
    item_id BIGINT NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
    qty NUMERIC(10,2) NOT NULL,
    PRIMARY KEY (ticket_id, item_id)
);
-- parts leave stock while they are on a ticket, and come back when taken off
CREATE FUNCTION sync_stock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE t BIGINT := CASE WHEN TG_OP = 'DELETE' THEN OLD.ticket_id ELSE NEW.ticket_id END;
BEGIN
    UPDATE inventory i SET quantity = i.quantity + u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    DELETE FROM stock_used WHERE ticket_id = t;
        INSERT INTO stock_used
            SELECT t, i.id, sum((x->>'qty')::numeric) FROM ticket_services s
            JOIN tickets k ON k.id = s.ticket_id
            CROSS JOIN jsonb_array_elements(s.items) x
            JOIN inventory i ON i.id = (x->>'inventoryId')::bigint AND i.shop_id = k.shop_id
            WHERE s.ticket_id = t AND x->>'kind' = 'part' GROUP BY i.id;
        UPDATE inventory i SET quantity = i.quantity - u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER stock_on_edit AFTER INSERT OR UPDATE OR DELETE ON ticket_services
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sync_stock();

-- text messages
CREATE TABLE messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    phone VARCHAR(16) NOT NULL,
    inbound BOOLEAN NOT NULL,
    body VARCHAR(1600) NOT NULL,
    sid VARCHAR(40) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
