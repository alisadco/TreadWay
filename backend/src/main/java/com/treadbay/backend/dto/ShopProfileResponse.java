package com.treadbay.backend.dto;

import com.treadbay.backend.model.ShopProfile;
import java.math.BigDecimal;

public record ShopProfileResponse(String name, String phone, String address, String logo,
    BigDecimal taxRate, boolean taxLabor) {
    public static ShopProfileResponse from(ShopProfile p) {
        return new ShopProfileResponse(p.getName(), orEmpty(p.getPhone()), orEmpty(p.getAddress()),
            orEmpty(p.getLogo()), p.getTaxRate(), p.isTaxLabor());
    }

    private static String orEmpty(String text) {
        return text == null ? "" : text;
    }
}
