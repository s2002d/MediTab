package com.medremind.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class MedicineDtos {

    private MedicineDtos() {}

    public record MedicineRequest(
            @NotBlank(message = "Medicine name is required.")
            @Size(max = 150, message = "Medicine name must be 150 characters or fewer.")
            String name,

            @NotBlank(message = "Strength is required.")
            @Size(max = 80, message = "Strength must be 80 characters or fewer.")
            String strength,

            @Min(value = 1, message = "Tablets per dose must be at least 1.")
            @Max(value = 50, message = "Tablets per dose cannot exceed 50.")
            int tabletsPerDose,

            @NotEmpty(message = "Add at least one daily dose time.")
            @Size(max = 12, message = "Maximum 12 daily times are supported.")
            List<@NotNull(message = "Dose time cannot be empty.") LocalTime> dailyTimes,

            @NotNull(message = "Start date is required.")
            LocalDate startDate,

            LocalDate endDate,

            @Size(max = 2000, message = "Instructions must be 2000 characters or fewer.")
            String instructions,

            @Min(value = 0, message = "Tablets in stock cannot be negative.")
            @Max(value = 10000, message = "Tablets in stock cannot exceed 10000.")
            int tabletsInStock
    ) {}

    public record RefillRequest(
            @Min(value = 1, message = "Refill quantity must be at least 1.")
            @Max(value = 10000, message = "Refill quantity cannot exceed 10000.")
            int addedTablets
    ) {}

    public record MedicineResponse(
            Long id,
            Long patientId,
            String name,
            String strength,
            int tabletsPerDose,
            List<LocalTime> dailyTimes,
            LocalDate startDate,
            LocalDate endDate,
            String instructions,
            int tabletsInStock,
            boolean active,
            int daysLeft,
            LocalDate stockRunOutDate,
            boolean lowStockWarning,
            boolean runsOutBeforeChannelling,
            long version
    ) {}
}
