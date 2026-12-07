package com.medremind.service;

import com.medremind.domain.Dose;
import com.medremind.domain.DoseStatus;
import com.medremind.dto.ChannellingDtos.ChannellingResponse;
import com.medremind.dto.DashboardDtos.AdherenceDay;
import com.medremind.dto.DashboardDtos.DashboardResponse;
import com.medremind.dto.DoseDtos.DoseResponse;
import com.medremind.dto.MedicineDtos.MedicineResponse;
import com.medremind.dto.PatientDtos.PatientResponse;
import com.medremind.dto.ReportDtos.ReportResponse;
import com.medremind.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Service
public class DashboardService {

    private final PatientService patientService;
    private final MedicineRepository medicineRepository;
    private final MedicineService medicineService;
    private final DoseRepository doseRepository;
    private final DoseService doseService;
    private final ChannellingAppointmentRepository channellingRepository;
    private final ChannellingService channellingService;
    private final MedicalReportRepository reportRepository;
    private final ReportService reportService;
    private final NotificationRepository notificationRepository;
    private final Clock clock;

    public DashboardService(
            PatientService patientService,
            MedicineRepository medicineRepository,
            MedicineService medicineService,
            DoseRepository doseRepository,
            DoseService doseService,
            ChannellingAppointmentRepository channellingRepository,
            ChannellingService channellingService,
            MedicalReportRepository reportRepository,
            ReportService reportService,
            NotificationRepository notificationRepository,
            Clock clock
    ) {
        this.patientService = patientService;
        this.medicineRepository = medicineRepository;
        this.medicineService = medicineService;
        this.doseRepository = doseRepository;
        this.doseService = doseService;
        this.channellingRepository = channellingRepository;
        this.channellingService = channellingService;
        this.reportRepository = reportRepository;
        this.reportService = reportService;
        this.notificationRepository = notificationRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(Long accountId, Long patientId) {
        PatientResponse patient = patientService.getPatient(accountId, patientId);
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        LocalDate startDay = today.minusDays(6);

        List<Dose> weekDoses = doseRepository
                .findAllByPatientIdAndPatientAccountIdAndScheduledAtBetweenOrderByScheduledAtAsc(
                        patientId, accountId, startDay.atStartOfDay(), today.atTime(LocalTime.MAX));

        List<DoseResponse> todayDoses = weekDoses.stream()
                .filter(d -> d.getScheduledAt().toLocalDate().equals(today))
                .map(d -> doseService.toResponse(d, now))
                .toList();

        List<AdherenceDay> adherence7Days = buildAdherenceSeries(startDay, today, weekDoses);

        ChannellingResponse nextChannelling = channellingRepository
                .findFirstByPatientIdAndPatientAccountIdAndAppointmentAtGreaterThanEqualOrderByAppointmentAtAsc(
                        patientId, accountId, now)
                .map(channellingService::toResponse)
                .orElse(null);

        LocalDate nextChannellingDate = nextChannelling != null ? nextChannelling.appointmentAt().toLocalDate() : null;

        List<MedicineResponse> medicines = medicineRepository
                .findAllByPatientIdAndPatientAccountIdOrderByActiveDescNameAsc(patientId, accountId)
                .stream()
                .map(m -> medicineService.toResponse(m, today, nextChannellingDate))
                .toList();

        ReportResponse latestReport = reportRepository
                .findFirstByPatientIdAndPatientAccountIdOrderByCreatedAtDesc(patientId, accountId)
                .map(reportService::toResponse)
                .orElse(null);

        long unreadCount = notificationRepository.countByAccountIdAndReadFalse(accountId);

        return new DashboardResponse(
                patient,
                todayDoses,
                adherence7Days,
                medicines,
                nextChannelling,
                latestReport,
                unreadCount
        );
    }

    public static List<AdherenceDay> buildAdherenceSeries(LocalDate startDay, LocalDate endDay, List<Dose> doses) {
        Map<LocalDate, List<Dose>> byDay = new LinkedHashMap<>();
        for (LocalDate day = startDay; !day.isAfter(endDay); day = day.plusDays(1)) {
            byDay.put(day, new ArrayList<>());
        }
        for (Dose dose : doses) {
            LocalDate day = dose.getScheduledAt().toLocalDate();
            List<Dose> list = byDay.get(day);
            if (list != null) {
                list.add(dose);
            }
        }

        List<AdherenceDay> result = new ArrayList<>();
        for (Map.Entry<LocalDate, List<Dose>> entry : byDay.entrySet()) {
            int taken = 0;
            int skipped = 0;
            int missed = 0;
            int pending = 0;
            for (Dose dose : entry.getValue()) {
                switch (dose.getStatus()) {
                    case TAKEN -> taken++;
                    case SKIPPED -> skipped++;
                    case MISSED -> missed++;
                    case PENDING, DUE -> pending++;
                }
            }
            int resolved = taken + skipped + missed;
            Integer percent = resolved == 0 ? null : Math.round((taken * 100.0f) / resolved);
            result.add(new AdherenceDay(entry.getKey(), taken, skipped, missed, pending, percent));
        }
        return result;
    }
}
