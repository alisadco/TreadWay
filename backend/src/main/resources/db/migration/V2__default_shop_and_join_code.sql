ALTER TABLE shops ADD COLUMN join_code VARCHAR(8);
UPDATE shops SET join_code = upper(substr(md5(random()::text || id), 1, 8));
ALTER TABLE shops ALTER COLUMN join_code SET NOT NULL;
ALTER TABLE shops ADD CONSTRAINT shops_join_code_key UNIQUE (join_code);

ALTER TABLE users ADD COLUMN default_shop_id BIGINT;
UPDATE users u SET default_shop_id =
    (SELECT min(shop_id) FROM user_shops WHERE user_id = u.id);
-- a user's default shop must be one they belong to
ALTER TABLE users ADD CONSTRAINT users_default_shop_fk
    FOREIGN KEY (id, default_shop_id) REFERENCES user_shops (user_id, shop_id)
    DEFERRABLE INITIALLY DEFERRED;
