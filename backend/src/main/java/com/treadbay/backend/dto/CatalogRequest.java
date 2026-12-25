package com.treadbay.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CatalogRequest(@NotNull @Size(max = 200) List<@NotNull @Valid CannedServiceDto> services) {}
