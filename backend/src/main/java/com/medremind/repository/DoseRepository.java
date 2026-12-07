package com.medremind.repository;

import com.medremind.domain.Dose;
import com.medremind.domain.DoseStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DoseRepository extends JpaRepository<Dose, Long> {

    @EntityGraph(attributePaths = {"medicine"})
    List<Dose> findAllByPatientIdAndPatientAccountIdAndScheduledAtBetweenOrderByScheduledAtAsc(
            Long patientId, Long accountId, LocalDateTime start, LocalDateTime end);

    @EntityGraph(attributePaths = {"medicine", "patient"})
    Optional<Dose> findByIdAndPatientIdAndPatientAccountId(Long id, Long patientId, Long accountId);

    boolean existsByMedicineIdAndScheduledAt(Long medicineId, LocalDateTime scheduledAt);

    @EntityGraph(attributePaths = {"medicine", "patient", "patient.account"})
    @Query("""
            SELECT d FROM Dose d
            WHERE d.status = :status
              AND d.scheduledAt <= :cutoff
              AND d.reminderSentAt IS NULL
            """)
    List<Dose> findPendingDosesToRemind(DoseStatus status, LocalDateTime cutoff);

    @EntityGraph(attributePaths = {"medicine", "patient", "patient.account"})
    @Query("""
            SELECT d FROM Dose d
            WHERE d.status IN :statuses
              AND d.scheduledAt < :overdueBefore
            """)
    List<Dose> findOverdueDoses(List<DoseStatus> statuses, LocalDateTime overdueBefore);

    List<Dose> findAllByPatientAccountIdOrderByScheduledAtAsc(Long accountId);
}
