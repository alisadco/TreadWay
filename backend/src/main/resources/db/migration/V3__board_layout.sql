CREATE TABLE board_columns (
    shop_id  BIGINT NOT NULL REFERENCES shops(id),
    id       VARCHAR(36) NOT NULL,
    name     VARCHAR(30) NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (shop_id, id)
);

CREATE TABLE board_placements (
    shop_id   BIGINT NOT NULL REFERENCES shops(id),
    ticket_id BIGINT NOT NULL,
    column_id VARCHAR(36) NOT NULL,
    PRIMARY KEY (shop_id, ticket_id)
);
