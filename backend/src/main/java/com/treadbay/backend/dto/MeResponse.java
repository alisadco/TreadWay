package com.treadbay.backend.dto;

import com.treadbay.backend.model.Shop;
import com.treadbay.backend.model.User;
import java.util.List;

public record MeResponse(Long id, String email, String fullName, Long defaultShopId, List<ShopResponse> shops) {
    public static MeResponse from(User user) {
        Shop defaultShop = user.getDefaultShop();
        return new MeResponse(user.getId(), user.getEmail(), user.getFullName(),
            defaultShop == null ? null : defaultShop.getId(),
            user.getShops().stream().map(ShopResponse::from).toList());
    }
}
