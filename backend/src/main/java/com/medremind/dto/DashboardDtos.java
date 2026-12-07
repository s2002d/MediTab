package com.medremind.dto;

import com.medremind.dto.ChannellingDtos.ChannellingResponse;
import com.medremind.dto.DoseDtos.DoseResponse;
import com.medremind.dto.MedicineDtos.MedicineResponse;
import com.medremind.dto.PatientDtos.PatientResponse;
import com.medremind.dto.ReportDtos.ReportResponse;

import java.time.LocalDate;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {}

    public record AdherenceDay(
            LocalDate date,
            int takenCount,
            int skippedCount,
            int missedCount,
            int pendingCount,
            Integer adherencePercent
    ) {}

    public record DashboardResponse(
            PatientResponse patient,
            List<DoseResponse> todayDoses,
            List<AdherenceDay> adherence7Days,
            List<MedicineResponse> medicines,
            ChannellingResponse nextChannelling,
            ReportResponse latestReport,
            long unreadNotificationCount
    ) {}
}
