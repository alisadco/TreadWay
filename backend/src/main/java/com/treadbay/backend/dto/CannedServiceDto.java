package com.treadbay.backend.dto;

import com.treadbay.backend.model.CannedService;
import com.treadbay.backend.validation.ItemList;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CannedServiceDto(
    @NotBlank @Size(max = 200) String name,
    @NotNull @ItemList @Size(max = 20000) String items
) {
    public static CannedServiceDto from(CannedService service) {
        return new CannedServiceDto(service.name(), service.items());
    }

    public CannedService toCannedService() {
        return new CannedService(name.trim(), items);
    }
}
