package com.treadbay.backend.dto;

import com.treadbay.backend.model.InventoryItem;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record InventoryItemDto(
    Long id,
    @NotBlank @Size(max = 200) String name,
    @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal price,
    @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal cost,
    @NotNull @Digits(integer = 8, fraction = 2) BigDecimal quantity,
    @NotNull @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal minQty,
    @NotNull @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal maxQty
) {
    public static InventoryItemDto from(InventoryItem i) {
        return new InventoryItemDto(i.getId(), i.getName(), i.getPrice(), i.getCost(), i.getQuantity(),
            i.getMinQty(), i.getMaxQty());
    }
}
