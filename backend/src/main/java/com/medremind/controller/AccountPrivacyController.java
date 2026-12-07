package com.medremind.controller;

import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.PrivacyService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/account")
public class AccountPrivacyController {

    private final PrivacyService privacyService;

    public AccountPrivacyController(PrivacyService privacyService) {
        this.privacyService = privacyService;
    }

    @GetMapping(value = "/export", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> exportData(@AuthenticationPrincipal AuthenticatedAccount account) {
        Map<String, Object> payload = privacyService.exportAllData(account.id());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"medremind-export.json\"")
                .body(payload);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(@AuthenticationPrincipal AuthenticatedAccount account) {
        privacyService.deleteAccount(account.id());
    }
}
