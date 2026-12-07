package com.medremind.controller;

import com.medremind.dto.DashboardDtos.DashboardResponse;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/patients/{patientId}/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public DashboardResponse get(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        return dashboardService.getDashboard(account.id(), patientId);
    }
}
