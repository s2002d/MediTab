package com.medremind.repository;

import com.medremind.domain.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findAllByAccountIdOrderByIdAsc(Long accountId);
    Optional<Patient> findByIdAndAccountId(Long id, Long accountId);
}
