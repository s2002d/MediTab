package com.medremind.controller;

import com.medremind.dto.MedicineDtos.*;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.MedicineService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/medicines")
public class MedicineController {

    private final MedicineService medicineService;

    public MedicineController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }

    @GetMapping
    public List<MedicineResponse> list(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        return medicineService.listMedicines(account.id(), patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicineResponse create(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @Valid @RequestBody MedicineRequest request
    ) {
        return medicineService.createMedicine(account.id(), patientId, request);
    }

    @PutMapping("/{medicineId}")
    public MedicineResponse update(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long medicineId,
            @Valid @RequestBody MedicineRequest request
    ) {
        return medicineService.updateMedicine(account.id(), patientId, medicineId, request);
    }

    @PostMapping("/{medicineId}/stop")
    public MedicineResponse stop(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long medicineId
    ) {
        return medicineService.stopMedicine(account.id(), patientId, medicineId);
    }

    @PostMapping("/{medicineId}/refill")
    public MedicineResponse refill(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long medicineId,
            @Valid @RequestBody RefillRequest request
    ) {
        return medicineService.refillMedicine(account.id(), patientId, medicineId, request);
    }
}
