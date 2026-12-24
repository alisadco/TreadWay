package com.treadbay.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record JoinShopRequest(
    @NotBlank @Size(max = 8) String code
) {}
