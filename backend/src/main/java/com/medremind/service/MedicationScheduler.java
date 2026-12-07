package com.medremind.service;

import com.medremind.domain.*;
import com.medremind.repository.ChannellingAppointmentRepository;
import com.medremind.repository.DoseRepository;
import com.medremind.repository.MedicineRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class MedicationScheduler {

    private static final Logger log = LoggerFactory.getLogger(MedicationScheduler.class);
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final MedicineRepository medicineRepository;
    private final DoseRepository doseRepository;
    private final ChannellingAppointmentRepository channellingRepository;
    private final MedicineService medicineService;
    private final NotificationService notificationService;
    private final Clock clock;

    public MedicationScheduler(
            MedicineRepository medicineRepository,
            DoseRepository doseRepository,
            ChannellingAppointmentRepository channellingRepository,
            MedicineService medicineService,
            NotificationService notificationService,
            Clock clock
    ) {
        this.medicineRepository = medicineRepository;
        this.doseRepository = doseRepository;
        this.channellingRepository = channellingRepository;
        this.medicineService = medicineService;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Scheduled(cron = "0 * * * * *")
    public void runEveryMinute() {
        try {
            processTick();
        } catch (Exception ex) {
            log.error("Scheduler tick failed with errorType={}", ex.getClass().getSimpleName());
        }
    }

    @Transactional
    public void processTick() {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();

        createTodayDoses(today, now);
        sendDueReminders(now);
        markOverdueAsMissed(now);
        checkLowStock(today, now);
        sendTomorrowChannellingReminders(today, now);
    }

    private void createTodayDoses(LocalDate today, LocalDateTime now) {
        List<Medicine> activeMedicines = medicineRepository.findAllActiveForDate(today);
        for (Medicine medicine : activeMedicines) {
            for (MedicineScheduleTime scheduleTime : medicine.getScheduleTimes()) {
                LocalDateTime scheduledAt = LocalDateTime.of(today, scheduleTime.getDoseTime());
                if (scheduledAt.isBefore(medicine.getScheduleEffectiveFrom())) {
                    continue;
                }
                if (doseRepository.existsByMedicineIdAndScheduledAt(medicine.getId(), scheduledAt)) {
                    continue;
                }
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
                    // Safe against duplicate creation on concurrent ticks.
                }
            }
        }
    }

    private void sendDueReminders(LocalDateTime now) {
        List<Dose> pending = doseRepository.findPendingDosesToRemind(DoseStatus.PENDING, now);
        for (Dose dose : pending) {
            if (DosingRules.isOverdue(dose.getScheduledAt(), now)) {
                continue;
            }
            dose.setStatus(DoseStatus.DUE);
            dose.setReminderSentAt(now);
            dose.setUpdatedAt(now);
            doseRepository.save(dose);

            Patient patient = dose.getPatient();
            Medicine medicine = dose.getMedicine();
            notificationService.createAndPublish(
                    patient.getAccount(),
                    patient,
                    NotificationType.DOSE_DUE,
                    "Medicine due now: " + medicine.getName(),
                    patient.getName() + " should take " + medicine.getTabletsPerDose() + " tablet(s) of "
                            + medicine.getName() + " (" + medicine.getStrength() + ") scheduled for "
                            + dose.getScheduledAt().toLocalTime().format(TIME_FORMAT) + "."
            );
        }
    }

    private void markOverdueAsMissed(LocalDateTime now) {
        LocalDateTime overdueBefore = now.minusMinutes(DosingRules.ON_TIME_GRACE_MINUTES);
        List<Dose> overdue = doseRepository.findOverdueDoses(List.of(DoseStatus.PENDING, DoseStatus.DUE), overdueBefore);
        for (Dose dose : overdue) {
            dose.setStatus(DoseStatus.MISSED);
            if (dose.getMissedNotifiedAt() == null) {
                dose.setMissedNotifiedAt(now);
                Patient patient = dose.getPatient();
                Medicine medicine = dose.getMedicine();
                notificationService.createAndPublish(
                        patient.getAccount(),
                        patient,
                        NotificationType.DOSE_MISSED,
                        "Missed dose alert: " + medicine.getName(),
                        patient.getName() + " missed the "
                                + dose.getScheduledAt().toLocalTime().format(TIME_FORMAT)
                                + " dose of " + medicine.getName() + " (" + medicine.getStrength() + ")."
                );
            }
            dose.setUpdatedAt(now);
            doseRepository.save(dose);
        }
    }

    private void checkLowStock(LocalDate today, LocalDateTime now) {
        List<Medicine> activeMedicines = medicineRepository.findAllActiveForDate(today);
        for (Medicine medicine : activeMedicines) {
            if (medicine.getLowStockNotifiedAt() != null) {
                continue;
            }
            LocalDate nextChannellingDate = medicineService.findNextChannellingDate(
                    medicine.getPatient().getAccount().getId(),
                    medicine.getPatient().getId()
            );
            medicineService.checkAndNotifyLowStock(medicine, nextChannellingDate, now);
        }
    }

    private void sendTomorrowChannellingReminders(LocalDate today, LocalDateTime now) {
        LocalDate tomorrow = today.plusDays(1);
        LocalDateTime start = tomorrow.atStartOfDay();
        LocalDateTime end = tomorrow.plusDays(1).atStartOfDay();
        List<ChannellingAppointment> appointments = channellingRepository.findTomorrowUnreminded(start, end);
        for (ChannellingAppointment appt : appointments) {
            appt.setRemindedAt(now);
            appt.setUpdatedAt(now);
            channellingRepository.save(appt);

            Patient patient = appt.getPatient();
            notificationService.createAndPublish(
                    patient.getAccount(),
                    patient,
                    NotificationType.CHANNELLING_TOMORROW,
                    "Channelling visit tomorrow",
                    patient.getName() + " has an appointment with " + appt.getDoctor()
                            + " at " + appt.getHospital() + " tomorrow at "
                            + appt.getAppointmentAt().toLocalTime().format(TIME_FORMAT) + "."
            );
        }
    }
}
