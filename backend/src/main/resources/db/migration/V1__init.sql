CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    full_name     VARCHAR(120) NOT NULL
);

CREATE TABLE shops (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  VARCHAR(120) NOT NULL,
    phone VARCHAR(30)
);

CREATE TABLE user_shops (
    user_id BIGINT NOT NULL REFERENCES users(id),
    shop_id BIGINT NOT NULL REFERENCES shops(id),
    PRIMARY KEY (user_id, shop_id)
);

CREATE TABLE customers (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id BIGINT NOT NULL REFERENCES shops(id),
    name    VARCHAR(120) NOT NULL,
    phone   VARCHAR(30),
    email   VARCHAR(255),
    UNIQUE (id, shop_id)
);

CREATE TABLE vehicles (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id    BIGINT NOT NULL REFERENCES shops(id),
    vin        VARCHAR(17),
    model_year INTEGER,
    make       VARCHAR(60),
    model      VARCHAR(60),
    trim_level VARCHAR(100),
    UNIQUE (shop_id, vin),
    UNIQUE (id, shop_id)
);

CREATE TABLE customer_vehicles (
    customer_id BIGINT NOT NULL REFERENCES customers(id),
    vehicle_id  BIGINT NOT NULL REFERENCES vehicles(id),
    PRIMARY KEY (customer_id, vehicle_id)
);

CREATE TABLE tickets (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    shop_id     BIGINT NOT NULL REFERENCES shops(id),
    customer_id BIGINT NOT NULL,
    vehicle_id  BIGINT NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'ESTIMATE'
                CHECK (status IN ('ESTIMATE','APPROVED','IN_PROGRESS','DONE','PAID')),
    description VARCHAR(1000),
    total       NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- the customer and vehicle must belong to the ticket's shop
    FOREIGN KEY (customer_id, shop_id) REFERENCES customers(id, shop_id),
    FOREIGN KEY (vehicle_id, shop_id) REFERENCES vehicles(id, shop_id)
);
