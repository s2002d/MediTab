package com.medremind.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class ChannellingDtos {

    private ChannellingDtos() {}

    public record ChannellingRequest(
            @NotBlank(message = "Doctor name is required.")
            @Size(max = 150, message = "Doctor name must be 150 characters or fewer.")
            String doctor,

            @NotBlank(message = "Hospital name is required.")
            @Size(max = 150, message = "Hospital name must be 150 characters or fewer.")
            String hospital,

            @NotNull(message = "Appointment date and time are required.")
            LocalDateTime appointmentAt,

            @Size(max = 2000, message = "Notes must be 2000 characters or fewer.")
            String notes
    ) {}

    public record ChannellingResponse(
            Long id,
            Long patientId,
            String doctor,
            String hospital,
            LocalDateTime appointmentAt,
            String notes,
            boolean reminded
    ) {}
}
