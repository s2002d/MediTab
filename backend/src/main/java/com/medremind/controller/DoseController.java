package com.medremind.controller;

import com.medremind.dto.DoseDtos.DoseResponse;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.DoseService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/doses")
public class DoseController {

    private final DoseService doseService;

    public DoseController(DoseService doseService) {
        this.doseService = doseService;
    }

    @GetMapping
    public List<DoseResponse> list(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return doseService.listDosesForDate(account.id(), patientId, date);
    }

    @PostMapping("/{doseId}/take")
    public DoseResponse take(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long doseId
    ) {
        return doseService.takeDose(account.id(), patientId, doseId);
    }

    @PostMapping("/{doseId}/skip")
    public DoseResponse skip(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long doseId
    ) {
        return doseService.skipDose(account.id(), patientId, doseId);
    }

    @PostMapping("/{doseId}/undo")
    public DoseResponse undo(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long doseId
    ) {
        return doseService.undoDose(account.id(), patientId, doseId);
    }
}
