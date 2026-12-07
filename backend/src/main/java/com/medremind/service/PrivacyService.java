package com.medremind.service;

import com.medremind.domain.Account;
import com.medremind.dto.AuthDtos.AccountResponse;
import com.medremind.dto.ChannellingDtos.ChannellingResponse;
import com.medremind.dto.DoseDtos.DoseResponse;
import com.medremind.dto.MedicineDtos.MedicineResponse;
import com.medremind.dto.NotificationDtos.NotificationResponse;
import com.medremind.dto.PatientDtos.PatientResponse;
import com.medremind.dto.ReportDtos.ReportResponse;
import com.medremind.exception.ApiException;
import com.medremind.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PrivacyService {

    private final AccountRepository accountRepository;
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

    public PrivacyService(
            AccountRepository accountRepository,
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
        this.accountRepository = accountRepository;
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
    public Map<String, Object> exportAllData(Long accountId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();

        List<PatientResponse> patients = patientService.listPatients(accountId);
        List<MedicineResponse> medicines = medicineRepository.findAllByPatientAccountIdOrderByIdAsc(accountId).stream()
                .map(m -> medicineService.toResponse(m, today, null))
                .toList();
        List<DoseResponse> doses = doseRepository.findAllByPatientAccountIdOrderByScheduledAtAsc(accountId).stream()
                .map(d -> doseService.toResponse(d, now))
                .toList();
        List<ChannellingResponse> appointments = channellingRepository
                .findAllByPatientAccountIdOrderByAppointmentAtAsc(accountId).stream()
                .map(channellingService::toResponse)
                .toList();
        List<ReportResponse> reports = reportRepository
                .findAllByPatientAccountIdOrderByCreatedAtDesc(accountId).stream()
                .map(reportService::toResponse)
                .toList();
        List<NotificationResponse> notifications = notificationRepository
                .findAllByAccountIdOrderByIdDesc(accountId).stream()
                .map(n -> new NotificationResponse(
                        n.getId(),
                        n.getPatient() != null ? n.getPatient().getId() : null,
                        n.getType(),
                        n.getTitle(),
                        n.getMessage(),
                        n.isRead(),
                        n.getCreatedAt()
                ))
                .toList();

        Map<String, Object> export = new LinkedHashMap<>();
        export.put("exportedAt", now.toString());
        export.put("timezone", clock.getZone().getId());
        export.put("account", new AccountResponse(
                account.getId(), account.getEmail(), account.getFullName(), account.getAccountType()));
        export.put("patients", patients);
        export.put("medicines", medicines);
        export.put("doses", doses);
        export.put("channellingAppointments", appointments);
        export.put("medicalReports", reports);
        export.put("notifications", notifications);
        return export;
    }

    @Transactional
    public void deleteAccount(Long accountId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));
        accountRepository.delete(account);
    }
}
