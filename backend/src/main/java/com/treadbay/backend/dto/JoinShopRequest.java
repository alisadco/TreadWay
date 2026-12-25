package com.treadbay.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record JoinShopRequest(
    @NotBlank @Pattern(regexp = "|[A-Za-z0-9]{8}", message = "must be 8 letters and numbers") String code
) {}
