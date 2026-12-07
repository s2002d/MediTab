package com.medremind.repository;

import com.medremind.domain.Medicine;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    @EntityGraph(attributePaths = {"scheduleTimes"})
    List<Medicine> findAllByPatientIdAndPatientAccountIdOrderByActiveDescNameAsc(Long patientId, Long accountId);

    @EntityGraph(attributePaths = {"scheduleTimes", "patient"})
    Optional<Medicine> findByIdAndPatientIdAndPatientAccountId(Long id, Long patientId, Long accountId);

    @EntityGraph(attributePaths = {"scheduleTimes", "patient", "patient.account"})
    @Query("""
            SELECT m FROM Medicine m
            WHERE m.active = true
              AND m.startDate <= :today
              AND (m.endDate IS NULL OR m.endDate >= :today)
            """)
    List<Medicine> findAllActiveForDate(LocalDate today);

    @EntityGraph(attributePaths = {"scheduleTimes"})
    List<Medicine> findAllByPatientAccountIdOrderByIdAsc(Long accountId);
}
