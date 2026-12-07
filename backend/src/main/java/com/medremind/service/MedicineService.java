package com.medremind.service;

import com.medremind.domain.*;
import com.medremind.dto.MedicineDtos.*;
import com.medremind.exception.ApiException;
import com.medremind.repository.ChannellingAppointmentRepository;
import com.medremind.repository.DoseRepository;
import com.medremind.repository.MedicineRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Service
public class MedicineService {

    private final MedicineRepository medicineRepository;
    private final DoseRepository doseRepository;
    private final ChannellingAppointmentRepository channellingRepository;
    private final PatientService patientService;
    private final NotificationService notificationService;
    private final Clock clock;

    public MedicineService(
            MedicineRepository medicineRepository,
            DoseRepository doseRepository,
            ChannellingAppointmentRepository channellingRepository,
            PatientService patientService,
            NotificationService notificationService,
            Clock clock
    ) {
        this.medicineRepository = medicineRepository;
        this.doseRepository = doseRepository;
        this.channellingRepository = channellingRepository;
        this.patientService = patientService;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<MedicineResponse> listMedicines(Long accountId, Long patientId) {
        patientService.requirePatient(accountId, patientId);
        LocalDate today = LocalDate.now(clock);
        LocalDate nextChannellingDate = findNextChannellingDate(accountId, patientId);
        return medicineRepository.findAllByPatientIdAndPatientAccountIdOrderByActiveDescNameAsc(patientId, accountId)
                .stream()
                .map(m -> toResponse(m, today, nextChannellingDate))
                .toList();
    }

    @Transactional
    public MedicineResponse createMedicine(Long accountId, Long patientId, MedicineRequest request) {
        validateDates(request.startDate(), request.endDate());
        Patient patient = patientService.requirePatient(accountId, patientId);
        LocalDateTime now = LocalDateTime.now(clock);

        Medicine medicine = new Medicine();
        medicine.setPatient(patient);
        applyMedicineFields(medicine, request);
        medicine.setActive(true);
        medicine.setScheduleEffectiveFrom(now);
        medicine.setCreatedAt(now);
        medicine.setUpdatedAt(now);

        Medicine saved = medicineRepository.save(medicine);
        generateUpcomingTodayDoses(saved, now);

        LocalDate nextChannellingDate = findNextChannellingDate(accountId, patientId);
        checkAndNotifyLowStock(saved, nextChannellingDate, now);
        return toResponse(saved, now.toLocalDate(), nextChannellingDate);
    }

    @Transactional
    public MedicineResponse updateMedicine(Long accountId, Long patientId, Long medicineId, MedicineRequest request) {
        validateDates(request.startDate(), request.endDate());
        Medicine medicine = requireMedicine(accountId, patientId, medicineId);
        LocalDateTime now = LocalDateTime.now(clock);

        Set<LocalTime> previousTimes = new TreeSet<>(
                medicine.getScheduleTimes().stream().map(MedicineScheduleTime::getDoseTime).toList()
        );
        Set<LocalTime> newTimes = new TreeSet<>(request.dailyTimes());
        boolean scheduleChanged = !Objects.equals(medicine.getStartDate(), request.startDate())
                || !Objects.equals(medicine.getEndDate(), request.endDate())
                || !Objects.equals(previousTimes, newTimes);

        applyMedicineFields(medicine, request);
        if (scheduleChanged) {
            medicine.setScheduleEffectiveFrom(now);
        }
        medicine.setUpdatedAt(now);

        Medicine saved = medicineRepository.save(medicine);
        if (saved.isActive()) {
            generateUpcomingTodayDoses(saved, now);
        }

        LocalDate nextChannellingDate = findNextChannellingDate(accountId, patientId);
        clearLowStockAlertIfRecovered(saved, now.toLocalDate(), nextChannellingDate);
        checkAndNotifyLowStock(saved, nextChannellingDate, now);
        return toResponse(saved, now.toLocalDate(), nextChannellingDate);
    }

    @Transactional
    public MedicineResponse stopMedicine(Long accountId, Long patientId, Long medicineId) {
        Medicine medicine = requireMedicine(accountId, patientId, medicineId);
        LocalDateTime now = LocalDateTime.now(clock);
        medicine.setActive(false);
        medicine.setUpdatedAt(now);
        Medicine saved = medicineRepository.save(medicine);
        return toResponse(saved, now.toLocalDate(), findNextChannellingDate(accountId, patientId));
    }

    @Transactional
    public MedicineResponse refillMedicine(Long accountId, Long patientId, Long medicineId, RefillRequest request) {
        Medicine medicine = requireMedicine(accountId, patientId, medicineId);
        LocalDateTime now = LocalDateTime.now(clock);
        medicine.setTabletsInStock(medicine.getTabletsInStock() + request.addedTablets());
        medicine.setUpdatedAt(now);

        LocalDate nextChannellingDate = findNextChannellingDate(accountId, patientId);
        clearLowStockAlertIfRecovered(medicine, now.toLocalDate(), nextChannellingDate);
        Medicine saved = medicineRepository.save(medicine);
        checkAndNotifyLowStock(saved, nextChannellingDate, now);
        return toResponse(saved, now.toLocalDate(), nextChannellingDate);
    }

    public Medicine requireMedicine(Long accountId, Long patientId, Long medicineId) {
        return medicineRepository.findByIdAndPatientIdAndPatientAccountId(medicineId, patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Medicine not found."));
    }

    public void checkAndNotifyLowStock(Medicine medicine, LocalDate nextChannellingDate, LocalDateTime now) {
        if (!medicine.isActive()) {
            return;
        }
        DosingRules.StockForecast forecast = DosingRules.calculateStockForecast(
                medicine.getTabletsInStock(),
                medicine.getTabletsPerDose(),
                medicine.getScheduleTimes().size(),
                now.toLocalDate(),
                nextChannellingDate
        );
        if (forecast.lowStockWarning() && medicine.getLowStockNotifiedAt() == null) {
            medicine.setLowStockNotifiedAt(now);
            medicineRepository.save(medicine);
            Patient patient = medicine.getPatient();
            String reason = forecast.runsOutBeforeChannelling()
                    ? "Stock may run out before the next channelling visit (" + nextChannellingDate + ")."
                    : "Only " + forecast.daysLeft() + " day(s) of supply left.";
            notificationService.createAndPublish(
                    patient.getAccount(),
                    patient,
                    NotificationType.LOW_STOCK,
                    "Low medicine stock: " + medicine.getName(),
                    patient.getName() + " has " + medicine.getTabletsInStock() + " tablet(s) of "
                            + medicine.getName() + " (" + medicine.getStrength() + ") left. " + reason
            );
        }
    }

    public LocalDate findNextChannellingDate(Long accountId, Long patientId) {
        return channellingRepository
                .findFirstByPatientIdAndPatientAccountIdAndAppointmentAtGreaterThanEqualOrderByAppointmentAtAsc(
                        patientId, accountId, LocalDateTime.now(clock))
                .map(c -> c.getAppointmentAt().toLocalDate())
                .orElse(null);
    }

    public MedicineResponse toResponse(Medicine medicine, LocalDate today, LocalDate nextChannellingDate) {
        List<LocalTime> times = medicine.getScheduleTimes().stream()
                .map(MedicineScheduleTime::getDoseTime)
                .sorted()
                .toList();
        DosingRules.StockForecast forecast = DosingRules.calculateStockForecast(
                medicine.getTabletsInStock(),
                medicine.getTabletsPerDose(),
                times.size(),
                today,
                nextChannellingDate
        );
        return new MedicineResponse(
                medicine.getId(),
                medicine.getPatient().getId(),
                medicine.getName(),
                medicine.getStrength(),
                medicine.getTabletsPerDose(),
                times,
                medicine.getStartDate(),
                medicine.getEndDate(),
                medicine.getInstructions(),
                medicine.getTabletsInStock(),
                medicine.isActive(),
                forecast.daysLeft(),
                forecast.stockRunOutDate(),
                forecast.lowStockWarning(),
                forecast.runsOutBeforeChannelling(),
                medicine.getVersion()
        );
    }

    private void generateUpcomingTodayDoses(Medicine medicine, LocalDateTime now) {
        LocalDate today = now.toLocalDate();
        if (medicine.getStartDate().isAfter(today)) {
            return;
        }
        if (medicine.getEndDate() != null && medicine.getEndDate().isBefore(today)) {
            return;
        }
        for (MedicineScheduleTime scheduleTime : medicine.getScheduleTimes()) {
            LocalDateTime scheduledAt = LocalDateTime.of(today, scheduleTime.getDoseTime());
            if (scheduledAt.isBefore(medicine.getScheduleEffectiveFrom())) {
                continue;
            }
            if (!doseRepository.existsByMedicineIdAndScheduledAt(medicine.getId(), scheduledAt)) {
                Dose dose = new Dose();
                dose.setMedicine(medicine);
                dose.setPatient(medicine.getPatient());
                dose.setScheduledAt(scheduledAt);
                dose.setStatus(DoseStatus.PENDING);
                dose.setTabletsDeducted(0);
                dose.setCreatedAt(now);
                dose.setUpdatedAt(now);
                try {
                    doseRepository.save(dose);
                } catch (DataIntegrityViolationException ignored) {
                    // Unique constraint prevents duplicate doses if scheduler ran concurrently.
                }
            }
        }
    }

    private void clearLowStockAlertIfRecovered(Medicine medicine, LocalDate today, LocalDate nextChannellingDate) {
        DosingRules.StockForecast forecast = DosingRules.calculateStockForecast(
                medicine.getTabletsInStock(),
                medicine.getTabletsPerDose(),
                medicine.getScheduleTimes().size(),
                today,
                nextChannellingDate
        );
        if (!forecast.lowStockWarning()) {
            medicine.setLowStockNotifiedAt(null);
        }
    }

    private void applyMedicineFields(Medicine medicine, MedicineRequest request) {
        medicine.setName(request.name().trim());
        medicine.setStrength(request.strength().trim());
        medicine.setTabletsPerDose(request.tabletsPerDose());
        medicine.setStartDate(request.startDate());
        medicine.setEndDate(request.endDate());
        medicine.setInstructions(request.instructions() == null || request.instructions().isBlank()
                ? null : request.instructions().trim());
        medicine.setTabletsInStock(request.tabletsInStock());

        Set<LocalTime> uniqueTimes = new TreeSet<>(request.dailyTimes());
        medicine.getScheduleTimes().clear();
        for (LocalTime time : uniqueTimes) {
            MedicineScheduleTime item = new MedicineScheduleTime();
            item.setMedicine(medicine);
            item.setDoseTime(time);
            medicine.getScheduleTimes().add(item);
        }
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (endDate != null && endDate.isBefore(startDate)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End date cannot be before start date.");
        }
    }
}
