package com.medremind.service;

import com.medremind.domain.Account;
import com.medremind.domain.Patient;
import com.medremind.dto.PatientDtos.PatientRequest;
import com.medremind.dto.PatientDtos.PatientResponse;
import com.medremind.exception.ApiException;
import com.medremind.repository.AccountRepository;
import com.medremind.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final AccountRepository accountRepository;
    private final Clock clock;

    public PatientService(PatientRepository patientRepository, AccountRepository accountRepository, Clock clock) {
        this.patientRepository = patientRepository;
        this.accountRepository = accountRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> listPatients(Long accountId) {
        return patientRepository.findAllByAccountIdOrderByIdAsc(accountId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PatientResponse getPatient(Long accountId, Long patientId) {
        return toResponse(requirePatient(accountId, patientId));
    }

    @Transactional
    public PatientResponse createPatient(Long accountId, PatientRequest request) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));
        LocalDateTime now = LocalDateTime.now(clock);

        Patient patient = new Patient();
        patient.setAccount(account);
        applyFields(patient, request);
        patient.setCreatedAt(now);
        patient.setUpdatedAt(now);
        return toResponse(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse updatePatient(Long accountId, Long patientId, PatientRequest request) {
        Patient patient = requirePatient(accountId, patientId);
        applyFields(patient, request);
        patient.setUpdatedAt(LocalDateTime.now(clock));
        return toResponse(patientRepository.save(patient));
    }

    @Transactional
    public void deletePatient(Long accountId, Long patientId) {
        Patient patient = requirePatient(accountId, patientId);
        patientRepository.delete(patient);
    }

    public Patient requirePatient(Long accountId, Long patientId) {
        return patientRepository.findByIdAndAccountId(patientId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Patient profile not found."));
    }

    private void applyFields(Patient patient, PatientRequest request) {
        patient.setName(request.name().trim());
        patient.setDateOfBirth(request.dateOfBirth());
        patient.setBloodGroup(trimToNull(request.bloodGroup()));
        patient.setAllergies(trimToNull(request.allergies()));
        patient.setConditions(trimToNull(request.conditions()));
        patient.setPatientPhone(trimToNull(request.patientPhone()));
        patient.setGuardianName(request.guardianName().trim());
        patient.setGuardianEmail(request.guardianEmail().trim().toLowerCase());
        patient.setGuardianPhone(trimToNull(request.guardianPhone()));
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private PatientResponse toResponse(Patient patient) {
        return new PatientResponse(
                patient.getId(),
                patient.getName(),
                patient.getDateOfBirth(),
                patient.getBloodGroup(),
                patient.getAllergies(),
                patient.getConditions(),
                patient.getPatientPhone(),
                patient.getGuardianName(),
                patient.getGuardianEmail(),
                patient.getGuardianPhone()
        );
    }
}
