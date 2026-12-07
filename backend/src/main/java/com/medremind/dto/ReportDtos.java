package com.medremind.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ReportDtos {

    private ReportDtos() {}

    public record TestResultItem(
            @Size(max = 150) String name,
            @Size(max = 100) String value,
            @Size(max = 60) String unit
    ) {}

    public record ExtractedMedicineItem(
            @Size(max = 150) String name,
            @Size(max = 80) String strength,
            Integer tabletsPerDose,
            List<String> dailyTimes,
            @Size(max = 500) String instructions
    ) {}

    public record ExtractedReportData(
            @Size(max = 150) String patientName,
            String dateOfBirth,
            @Size(max = 20) String bloodGroup,
            @Size(max = 2000) String allergies,
            @Size(max = 2000) String conditions,
            @Valid List<TestResultItem> testResults,
            @Valid List<ExtractedMedicineItem> medicines,
            String reportDate,
            String nextVisitDate,
            @Size(max = 150) String doctor,
            @Size(max = 150) String hospital,
            @Size(max = 2000) String summary
    ) {}

    public record ExtractReportResponse(
            String originalFilename,
            String contentType,
            ExtractedReportData extracted
    ) {}

    public record ConfirmReportRequest(
            @NotBlank(message = "Filename is required.")
            @Size(max = 255)
            String originalFilename,

            @NotBlank(message = "Content type is required.")
            @Size(max = 100)
            String contentType,

            @NotNull(message = "Report data is required.")
            @Valid
            ExtractedReportData extracted,

            boolean applyProfileUpdates,
            boolean createNextVisit
    ) {}

    public record ReportResponse(
            Long id,
            Long patientId,
            LocalDate reportDate,
            String doctor,
            String hospital,
            String summary,
            String originalFilename,
            String contentType,
            ExtractedReportData extracted,
            LocalDateTime createdAt
    ) {}
}
