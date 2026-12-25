package com.treadbay.backend.dto;

import com.treadbay.backend.validation.EmailAddress;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;

public record RegisterRequest(
    @NotBlank @EmailAddress @Size(max = 255) String email,
    @NotBlank @Size(min = 8, max = 72, message = "must have 8 to 72 characters") String password,
    @NotBlank @Size(max = 120) String fullName
) {
    // the password hash only reads 72 bytes, and letters such as é take more than one
    @AssertTrue(message = "Password is too long. Use fewer accented letters or emoji")
    public boolean isPasswordShortEnough() {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
