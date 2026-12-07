package com.medremind.dto;

import com.medremind.domain.DoseStatus;
import com.medremind.domain.DoseTimeliness;

import java.time.LocalDateTime;

public final class DoseDtos {

    private DoseDtos() {}

    public record DoseResponse(
            Long id,
            Long medicineId,
            String medicineName,
            String strength,
            int tabletsPerDose,
            String instructions,
            LocalDateTime scheduledAt,
            DoseStatus status,
            LocalDateTime takenAt,
            DoseTimeliness takenTimeliness,
            int tabletsDeducted,
            boolean canTakeNow,
            long version
    ) {}
}
