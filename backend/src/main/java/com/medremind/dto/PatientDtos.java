package com.medremind.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public final class PatientDtos {

    private PatientDtos() {}

    public record PatientRequest(
            @NotBlank(message = "Patient name is required.")
            @Size(max = 150, message = "Patient name must be 150 characters or fewer.")
            String name,

            LocalDate dateOfBirth,

            @Size(max = 10, message = "Blood group must be 10 characters or fewer.")
            String bloodGroup,

            @Size(max = 2000, message = "Allergies must be 2000 characters or fewer.")
            String allergies,

            @Size(max = 2000, message = "Conditions must be 2000 characters or fewer.")
            String conditions,

            @Size(max = 30, message = "Patient phone must be 30 characters or fewer.")
            String patientPhone,

            @NotBlank(message = "Guardian name is required.")
            @Size(max = 150, message = "Guardian name must be 150 characters or fewer.")
            String guardianName,

            @NotBlank(message = "Guardian email is required.")
            @Email(message = "Please enter a valid guardian email address.")
            @Size(max = 255, message = "Guardian email must be 255 characters or fewer.")
            String guardianEmail,

            @Size(max = 30, message = "Guardian phone must be 30 characters or fewer.")
            String guardianPhone
    ) {}

    public record PatientResponse(
            Long id,
            String name,
            LocalDate dateOfBirth,
            String bloodGroup,
            String allergies,
            String conditions,
            String patientPhone,
            String guardianName,
            String guardianEmail,
            String guardianPhone
    ) {}
}
