package com.medremind.repository;

import com.medremind.domain.MedicalReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MedicalReportRepository extends JpaRepository<MedicalReport, Long> {
    List<MedicalReport> findAllByPatientIdAndPatientAccountIdOrderByCreatedAtDesc(Long patientId, Long accountId);
    Optional<MedicalReport> findByIdAndPatientIdAndPatientAccountId(Long id, Long patientId, Long accountId);
    Optional<MedicalReport> findFirstByPatientIdAndPatientAccountIdOrderByCreatedAtDesc(Long patientId, Long accountId);
    List<MedicalReport> findAllByPatientAccountIdOrderByCreatedAtDesc(Long accountId);
}
