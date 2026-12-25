package com.treadbay.backend.dto;

import com.treadbay.backend.validation.EmailAddress;
import com.treadbay.backend.validation.Phone;
import com.treadbay.backend.validation.StateCode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerRequest(
    @NotBlank @Size(max = 59) String firstName,
    @Size(max = 60) String lastName,
    @NotBlank @Phone @Size(max = 30) String phone,
    @EmailAddress @Size(max = 255) String email,
    @Size(max = 200) String address,
    @Size(max = 80) String city,
    @StateCode String state,
    @Pattern(regexp = "|\\d{5}(-\\d{4})?|[A-Za-z]\\d[A-Za-z][ -]?\\d[A-Za-z]\\d",
        message = "must look like 48201, 48201-1234 or N9A 1A1") String zip
) {
    public String fullName() {
        return (firstName.trim() + " " + (lastName == null ? "" : lastName.trim())).trim();
    }
}
