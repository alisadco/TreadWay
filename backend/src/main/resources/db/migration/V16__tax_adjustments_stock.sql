ALTER TABLE shops ADD COLUMN tax_rate NUMERIC(6,3) NOT NULL DEFAULT 0, ADD COLUMN tax_labor BOOLEAN NOT NULL DEFAULT false;
-- price stays what the customer pays; extra records the base price, discount or surcharge, and tax
ALTER TABLE ticket_services ADD COLUMN extra JSONB NOT NULL DEFAULT '{}';

-- parts now leave stock as soon as they are on a ticket, and come back when taken off
DROP TRIGGER stock_on_move ON board_placements;
CREATE OR REPLACE FUNCTION sync_stock() RETURNS trigger LANGUAGE plpgsql AS $$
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
-- count the parts already on existing tickets (keep this last)
UPDATE ticket_services SET position = position;
