package com.medremind.dto;

import com.medremind.domain.AccountType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required.")
            @Size(max = 150, message = "Full name must be 150 characters or fewer.")
            String fullName,

            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 255, message = "Email must be 255 characters or fewer.")
            String email,

            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters.")
            String password,

            @NotNull(message = "Please choose Patient or Guardian.")
            AccountType accountType
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Please enter a valid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record AccountResponse(
            Long id,
            String email,
            String fullName,
            AccountType accountType
    ) {}

    public record AuthResponse(
            String token,
            AccountResponse account
    ) {}
}
