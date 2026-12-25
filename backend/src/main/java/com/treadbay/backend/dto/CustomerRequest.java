package com.treadbay.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CustomerRequest(
    @NotBlank @Size(max = 59) String firstName,
    @Size(max = 60) String lastName,
    @NotBlank @Size(max = 30) String phone,
    @Size(max = 255) String email,
    @Size(max = 200) String address,
    @Size(max = 80) String city,
    @Size(max = 2) String state,
    @Size(max = 10) String zip
) {
    public String fullName() {
        return (firstName.trim() + " " + (lastName == null ? "" : lastName.trim())).trim();
    }
}
