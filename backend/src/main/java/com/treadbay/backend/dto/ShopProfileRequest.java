package com.treadbay.backend.dto;

import com.treadbay.backend.validation.Phone;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ShopProfileRequest(
    @Phone @Size(max = 30) String phone,
    @Size(max = 200) String address,
    @Size(max = 3000000) @Pattern(regexp = "|data:image/png;base64,[A-Za-z0-9+/=]+", message = "must be a PNG picture")
    String logo,
    @DecimalMin("0") @DecimalMax("30") @Digits(integer = 2, fraction = 3) BigDecimal taxRate,
    Boolean taxLabor
) {}
