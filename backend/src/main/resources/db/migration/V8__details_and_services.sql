ALTER TABLE customers ADD COLUMN first_name VARCHAR(60), ADD COLUMN last_name VARCHAR(60),
    ADD COLUMN address VARCHAR(200), ADD COLUMN city VARCHAR(80), ADD COLUMN state VARCHAR(2), ADD COLUMN zip VARCHAR(10);
UPDATE customers SET first_name = left(split_part(name, ' ', 1), 60),
    last_name = left(trim(substr(name, length(split_part(name, ' ', 1)) + 1)), 60);
CREATE TABLE ticket_services (
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    position  INTEGER NOT NULL,
    name      VARCHAR(200) NOT NULL,
    price     NUMERIC(10,2) NOT NULL,
    PRIMARY KEY (ticket_id, position)
);
INSERT INTO ticket_services SELECT id, 0, left(coalesce(description, 'Service'), 200), total
    FROM tickets WHERE coalesce(description, '') <> '' OR total > 0;
