package com.medremind.controller;

import com.medremind.dto.PatientDtos.PatientRequest;
import com.medremind.dto.PatientDtos.PatientResponse;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping
    public List<PatientResponse> list(@AuthenticationPrincipal AuthenticatedAccount account) {
        return patientService.listPatients(account.id());
    }

    @GetMapping("/{patientId}")
    public PatientResponse get(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        return patientService.getPatient(account.id(), patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PatientResponse create(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @Valid @RequestBody PatientRequest request
    ) {
        return patientService.createPatient(account.id(), request);
    }

    @PutMapping("/{patientId}")
    public PatientResponse update(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @Valid @RequestBody PatientRequest request
    ) {
        return patientService.updatePatient(account.id(), patientId, request);
    }

    @DeleteMapping("/{patientId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        patientService.deletePatient(account.id(), patientId);
    }
}
