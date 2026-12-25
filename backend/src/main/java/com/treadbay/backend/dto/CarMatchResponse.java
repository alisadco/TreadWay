package com.treadbay.backend.dto;

import com.treadbay.backend.model.Vehicle;
import java.util.List;

/** A car found by a search, with everyone who owns it. */
public record CarMatchResponse(CarDto car, List<CustomerResponse> owners) {
    public static CarMatchResponse from(Vehicle v) {
        return new CarMatchResponse(CarDto.from(v), v.getOwners().stream().map(CustomerResponse::from).toList());
    }
}
