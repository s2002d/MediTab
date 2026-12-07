package com.medremind.controller;

import com.medremind.dto.ChannellingDtos.ChannellingRequest;
import com.medremind.dto.ChannellingDtos.ChannellingResponse;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.ChannellingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/channelling")
public class ChannellingController {

    private final ChannellingService channellingService;

    public ChannellingController(ChannellingService channellingService) {
        this.channellingService = channellingService;
    }

    @GetMapping
    public List<ChannellingResponse> list(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId
    ) {
        return channellingService.listAppointments(account.id(), patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChannellingResponse create(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @Valid @RequestBody ChannellingRequest request
    ) {
        return channellingService.createAppointment(account.id(), patientId, request);
    }

    @PutMapping("/{appointmentId}")
    public ChannellingResponse update(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long appointmentId,
            @Valid @RequestBody ChannellingRequest request
    ) {
        return channellingService.updateAppointment(account.id(), patientId, appointmentId, request);
    }

    @DeleteMapping("/{appointmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long patientId,
            @PathVariable Long appointmentId
    ) {
        channellingService.deleteAppointment(account.id(), patientId, appointmentId);
    }
}
