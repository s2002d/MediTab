package com.medremind.controller;

import com.medremind.dto.ReportDtos.*;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping(value = "/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ExtractReportResponse extract(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @RequestParam("consent") boolean consent,
            @RequestPart("file") MultipartFile file
    ) {
        return reportService.extractReport(account.id(), patientId, consent, file);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse confirmAndSave(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @Valid @RequestBody ConfirmReportRequest request
    ) {
        return reportService.confirmAndSave(account.id(), patientId, request);
    }

    @GetMapping
    public List<ReportResponse> list(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        return reportService.listReports(account.id(), patientId);
    }

    @GetMapping("/{reportId}")
    public ReportResponse get(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long reportId
    ) {
        return reportService.getReport(account.id(), patientId, reportId);
    }
}
