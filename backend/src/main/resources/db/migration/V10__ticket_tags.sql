CREATE TABLE ticket_tags (
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    position  INTEGER NOT NULL,
    name      VARCHAR(30) NOT NULL,
    color     VARCHAR(7) NOT NULL,
    PRIMARY KEY (ticket_id, position)
);
