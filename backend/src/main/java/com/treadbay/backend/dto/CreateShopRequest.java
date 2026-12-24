package com.treadbay.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateShopRequest(
    @NotBlank @Size(max = 120) String name,
    @Size(max = 30) String phone
) {}
