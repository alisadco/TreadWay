CREATE TABLE inventory (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id BIGINT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    price NUMERIC(8,2) NOT NULL CHECK (price >= 0),
    cost NUMERIC(8,2) NOT NULL CHECK (cost >= 0),
    quantity NUMERIC(10,2) NOT NULL
);
ALTER TABLE ticket_services ADD COLUMN items JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(items) = 'array');
ALTER TABLE shop_services ADD COLUMN items JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(items) = 'array');
UPDATE shop_services SET items = jsonb_build_array(jsonb_build_object('kind','misc','name',name,'qty',1,'price',price + labor));
ALTER TABLE shop_services DROP COLUMN price, DROP COLUMN labor;

CREATE TABLE stock_used (
    ticket_id BIGINT NOT NULL,
    item_id BIGINT NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
    qty NUMERIC(10,2) NOT NULL,
    PRIMARY KEY (ticket_id, item_id)
);
-- puts a ticket's parts back, then takes them out again if the ticket is in Invoice
CREATE FUNCTION sync_stock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE t BIGINT := CASE WHEN TG_OP = 'DELETE' THEN OLD.ticket_id ELSE NEW.ticket_id END;
BEGIN
    UPDATE inventory i SET quantity = i.quantity + u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    DELETE FROM stock_used WHERE ticket_id = t;
    IF EXISTS (SELECT 1 FROM board_placements WHERE ticket_id = t AND column_id = 'invoice') THEN
        INSERT INTO stock_used
            SELECT t, i.id, sum((x->>'qty')::numeric) FROM ticket_services s
            JOIN tickets k ON k.id = s.ticket_id
            CROSS JOIN jsonb_array_elements(s.items) x
            JOIN inventory i ON i.id = (x->>'inventoryId')::bigint AND i.shop_id = k.shop_id
            WHERE s.ticket_id = t AND x->>'kind' = 'part' GROUP BY i.id;
        UPDATE inventory i SET quantity = i.quantity - u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER stock_on_move AFTER INSERT OR UPDATE OR DELETE ON board_placements
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sync_stock();
CREATE CONSTRAINT TRIGGER stock_on_edit AFTER INSERT OR UPDATE OR DELETE ON ticket_services
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sync_stock();
