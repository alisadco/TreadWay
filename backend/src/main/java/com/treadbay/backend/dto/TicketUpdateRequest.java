package com.treadbay.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record TicketUpdateRequest(
    Long customerId,
    Long vehicleId,
    @NotNull @Size(max = 30) List<@Valid ServiceLineDto> services,
    @Min(0) Integer odoIn,
    @Min(0) Integer odoOut,
    @NotNull @Size(max = 10) List<@Valid TagDto> tags
) {
    public BigDecimal total() {
        return services.stream().map(ServiceLineDto::price).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public String serviceNames() {
        return String.join(", ", services.stream().map(ServiceLineDto::name).toList());
    }
}
