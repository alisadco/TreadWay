package com.treadbay.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CatalogRequest(
    @NotNull @Size(max = 200, message = "can have at most {max} entries")
    List<@NotNull @Valid CannedServiceDto> services
) {}
