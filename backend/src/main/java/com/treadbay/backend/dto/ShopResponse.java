package com.treadbay.backend.dto;

import com.treadbay.backend.model.Shop;

public record ShopResponse(Long id, String name, String joinCode) {
    public static ShopResponse from(Shop shop) {
        return new ShopResponse(shop.getId(), shop.getName(), shop.getJoinCode());
    }
}
