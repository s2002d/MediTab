package com.medremind.service;

import com.medremind.domain.*;
import com.medremind.dto.DoseDtos.DoseResponse;
import com.medremind.exception.ApiException;
import com.medremind.repository.DoseRepository;
import com.medremind.repository.MedicineRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
public class DoseService {

    private final DoseRepository doseRepository;
    private final MedicineRepository medicineRepository;
    private final PatientService patientService;
    private final MedicineService medicineService;
    private final NotificationService notificationService;
    private final Clock clock;

    public DoseService(
            DoseRepository doseRepository,
            MedicineRepository medicineRepository,
            PatientService patientService,
            MedicineService medicineService,
            NotificationService notificationService,
            Clock clock
    ) {
        this.doseRepository = doseRepository;
        this.medicineRepository = medicineRepository;
        this.patientService = patientService;
        this.medicineService = medicineService;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<DoseResponse> listDosesForDate(Long accountId, Long patientId, LocalDate date) {
        patientService.requirePatient(accountId, patientId);
        LocalDate target = date != null ? date : LocalDate.now(clock);
        LocalDateTime start = target.atStartOfDay();
        LocalDateTime end = target.atTime(LocalTime.MAX);
        LocalDateTime now = LocalDateTime.now(clock);
        return doseRepository.findAllByPatientIdAndPatientAccountIdAndScheduledAtBetweenOrderByScheduledAtAsc(
                        patientId, accountId, start, end)
                .stream()
                .map(d -> toResponse(d, now))
                .toList();
    }

    @Transactional
    public DoseResponse takeDose(Long accountId, Long patientId, Long doseId) {
        Dose dose = requireDose(accountId, patientId, doseId);
        LocalDateTime now = LocalDateTime.now(clock);

        DosingRules.validateCanTakeDose(dose.getStatus(), dose.getScheduledAt(), now);
        DoseTimeliness timeliness = DosingRules.evaluateTimeliness(dose.getScheduledAt(), now);

        Medicine medicine = dose.getMedicine();
        int deducted = Math.min(medicine.getTabletsInStock(), medicine.getTabletsPerDose());
        medicine.setTabletsInStock(medicine.getTabletsInStock() - deducted);
        medicine.setUpdatedAt(now);
        medicineRepository.save(medicine);

        dose.setStatus(DoseStatus.TAKEN);
        dose.setTakenAt(now);
        dose.setTakenTimeliness(timeliness);
        dose.setTabletsDeducted(deducted);
        dose.setUpdatedAt(now);
        Dose saved = doseRepository.save(dose);

        Patient patient = dose.getPatient();
        NotificationType type = timeliness == DoseTimeliness.ON_TIME
                ? NotificationType.DOSE_TAKEN_ON_TIME
                : NotificationType.DOSE_TAKEN_LATE;
        String title = timeliness == DoseTimeliness.ON_TIME
                ? "Dose taken on time: " + medicine.getName()
                : "Dose taken late: " + medicine.getName();
        String message = patient.getName() + " took " + medicine.getName() + " (" + medicine.getStrength() + ") "
                + (timeliness == DoseTimeliness.ON_TIME ? "on time." : "late.");
        notificationService.createAndPublish(patient.getAccount(), patient, type, title, message);

        LocalDate nextChannellingDate = medicineService.findNextChannellingDate(accountId, patientId);
        medicineService.checkAndNotifyLowStock(medicine, nextChannellingDate, now);

        return toResponse(saved, now);
    }

    @Transactional
    public DoseResponse skipDose(Long accountId, Long patientId, Long doseId) {
        Dose dose = requireDose(accountId, patientId, doseId);
        if (dose.getStatus() == DoseStatus.TAKEN) {
            throw new ApiException(HttpStatus.CONFLICT, "Undo the taken dose before skipping it.");
        }
        if (dose.getStatus() == DoseStatus.SKIPPED) {
            throw new ApiException(HttpStatus.CONFLICT, "This dose is already marked as skipped.");
        }
        LocalDateTime now = LocalDateTime.now(clock);
        dose.setStatus(DoseStatus.SKIPPED);
        dose.setTakenAt(null);
        dose.setTakenTimeliness(null);
        dose.setTabletsDeducted(0);
        dose.setUpdatedAt(now);
        return toResponse(doseRepository.save(dose), now);
    }

    @Transactional
    public DoseResponse undoDose(Long accountId, Long patientId, Long doseId) {
        Dose dose = requireDose(accountId, patientId, doseId);
        if (dose.getStatus() != DoseStatus.TAKEN && dose.getStatus() != DoseStatus.SKIPPED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only taken or skipped doses can be undone.");
        }
        LocalDateTime now = LocalDateTime.now(clock);

        if (dose.getStatus() == DoseStatus.TAKEN && dose.getTabletsDeducted() > 0) {
            Medicine medicine = dose.getMedicine();
            medicine.setTabletsInStock(medicine.getTabletsInStock() + dose.getTabletsDeducted());
            medicine.setUpdatedAt(now);
            medicineRepository.save(medicine);
        }

        dose.setStatus(DosingRules.statusOnUndo(dose.getScheduledAt(), now));
        dose.setTakenAt(null);
        dose.setTakenTimeliness(null);
        dose.setTabletsDeducted(0);
        dose.setUpdatedAt(now);
        return toResponse(doseRepository.save(dose), now);
    }

    public DoseResponse toResponse(Dose dose, LocalDateTime now) {
        boolean canTakeNow = dose.getStatus() != DoseStatus.TAKEN
                && !now.isBefore(dose.getScheduledAt().minusMinutes(DosingRules.MAX_EARLY_MINUTES));
        return new DoseResponse(
                dose.getId(),
                dose.getMedicine().getId(),
                dose.getMedicine().getName(),
                dose.getMedicine().getStrength(),
                dose.getMedicine().getTabletsPerDose(),
                dose.getMedicine().getInstructions(),
                dose.getScheduledAt(),
                dose.getStatus(),
                dose.getTakenAt(),
                dose.getTakenTimeliness(),
                dose.getTabletsDeducted(),
                canTakeNow,
                dose.getVersion()
        );
    }

    private Dose requireDose(Long accountId, Long patientId, Long doseId) {
        return doseRepository.findByIdAndPatientIdAndPatientAccountId(doseId, patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Dose not found."));
    }
}
