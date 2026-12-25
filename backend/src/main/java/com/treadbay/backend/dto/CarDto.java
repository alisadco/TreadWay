package com.treadbay.backend.dto;

import com.treadbay.backend.model.Vehicle;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CarDto(
    Long id,
    @NotNull @Min(1900) @Max(2100) Integer year,
    @NotBlank @Size(max = 60) String make,
    @NotBlank @Size(max = 60) String model,
    @Size(max = 100) String trim,
    @Size(max = 20) String color,
    @Size(max = 10) String plate,
    @Size(max = 2) String plateState,
    @Size(max = 17) String vin
) {
    public static CarDto from(Vehicle v) {
        return new CarDto(v.getId(), v.getModelYear(), v.getMake(), v.getModel(), v.getTrimLevel(),
            v.getColor(), v.getPlate(), v.getPlateState(), v.getVin());
    }
}
