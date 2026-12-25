package com.treadbay.backend.dto;

import com.treadbay.backend.model.Customer;
import java.util.List;

public record CustomerResponse(Long id, String name, String phone, String firstName, String lastName, String email,
    String address, String city, String state, String zip, List<CarDto> cars) {
    public static CustomerResponse from(Customer c) {
        return new CustomerResponse(c.getId(), c.getName(), c.getPhone(), c.getFirstName(), c.getLastName(),
            c.getEmail(), c.getAddress(), c.getCity(), c.getState(), c.getZip(),
            c.getVehicles().stream().map(CarDto::from).toList());
    }
}
