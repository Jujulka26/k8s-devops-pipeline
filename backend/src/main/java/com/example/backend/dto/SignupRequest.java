package com.example.backend.dto;

import java.nio.charset.StandardCharsets;

import io.swagger.v3.oas.annotations.Hidden;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank(message = "Please enter your name.")
        @Size(max = 255, message = "Name is too long.")
        String name,

        @NotBlank(message = "Please enter your email.")
        @Email(message = "Please enter a valid email.")
        @Size(max = 255, message = "Email is too long.")
        String email,

        @NotNull(message = "Please enter a password.")
        @Size(min = 8, message = "Password must be at least 8 characters.")
        String password) {

    // BCrypt cannot hash more than 72 bytes
    @Hidden
    @AssertTrue(message = "Password is too long.")
    public boolean isPasswordShortEnough() {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
