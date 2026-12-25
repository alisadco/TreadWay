package com.treadbay.backend.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.treadbay.backend.model.Vehicle;
import com.treadbay.backend.validation.StateCode;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Year;

public record CarDto(
    Long id,
    @NotNull @Min(1900) Integer year,
    @NotBlank @Size(max = 60) String make,
    @NotBlank @Size(max = 60) String model,
    @Size(max = 100) String trim,
    @Size(max = 20) String color,
    @Size(max = 10) @Pattern(regexp = "[A-Za-z0-9 .-]*", message = "can only have letters and numbers")
    String plate,
    @StateCode String plateState,
    @Size(max = 17) String vin
) {
    private static final int FIRST_YEAR_OF_17_CHARACTER_VINS = 1981;

    // next year's models are sold early
    @JsonIgnore
    @AssertTrue(message = "Year is too far in the future")
    public boolean isYearPossible() {
        return year == null || year <= Year.now().getValue() + 2;
    }

    @JsonIgnore
    @AssertTrue(message = "VIN must be 17 letters and numbers, without I, O or Q")
    public boolean isVinPossible() {
        if (vin == null || vin.isBlank()) return true;
        String code = vin.replaceAll("[ -]", "").toUpperCase();
        if (year != null && year < FIRST_YEAR_OF_17_CHARACTER_VINS) return code.matches("[A-Z0-9]+");
        return code.matches("[A-HJ-NPR-Z0-9]{17}");
    }

    public static CarDto from(Vehicle v) {
        return new CarDto(v.getId(), v.getModelYear(), v.getMake(), v.getModel(), v.getTrimLevel(),
            v.getColor(), v.getPlate(), v.getPlateState(), v.getVin());
    }
}
