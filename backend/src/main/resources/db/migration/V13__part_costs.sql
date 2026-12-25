-- Keeps what each part cost when it went on the ticket, so profit in the past doesn't change
-- when an item gets a new cost or is deleted.
ALTER TABLE stock_used ADD COLUMN cost NUMERIC(8,2);
UPDATE stock_used u SET cost = i.cost FROM inventory i WHERE i.id = u.item_id; -- the best guess for older tickets
ALTER TABLE stock_used ALTER COLUMN cost SET NOT NULL;
ALTER TABLE stock_used DROP CONSTRAINT stock_used_item_id_fkey; -- rows now outlive a deleted item

CREATE OR REPLACE FUNCTION sync_stock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    t BIGINT := CASE WHEN TG_OP = 'DELETE' THEN OLD.ticket_id ELSE NEW.ticket_id END;
    costs JSONB; -- item id to the cost already recorded for this ticket
BEGIN
    SELECT jsonb_object_agg(item_id, cost) INTO costs FROM stock_used WHERE ticket_id = t;
    UPDATE inventory i SET quantity = i.quantity + u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    DELETE FROM stock_used WHERE ticket_id = t;
    INSERT INTO stock_used (ticket_id, item_id, qty, cost)
        SELECT t, p.item_id, sum(p.qty), coalesce((costs->>p.item_id::text)::numeric, i.cost)
        FROM (SELECT k.shop_id, (x->>'inventoryId')::bigint AS item_id, (x->>'qty')::numeric AS qty
              FROM ticket_services s
              JOIN tickets k ON k.id = s.ticket_id
              CROSS JOIN jsonb_array_elements(s.items) x
              WHERE s.ticket_id = t AND x->>'kind' = 'part') p
        LEFT JOIN inventory i ON i.id = p.item_id AND i.shop_id = p.shop_id
        WHERE i.id IS NOT NULL OR costs->>p.item_id::text IS NOT NULL
        GROUP BY p.item_id, i.cost;
    UPDATE inventory i SET quantity = i.quantity - u.qty FROM stock_used u WHERE u.ticket_id = t AND u.item_id = i.id;
    RETURN NULL;
END $$;
CREATE INDEX ticket_payments_by_date ON ticket_payments (created_at);
