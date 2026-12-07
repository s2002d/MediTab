package com.medremind.service;

import com.medremind.domain.NotificationType;

public record NotificationEvent(
        Long accountId,
        Long patientId,
        NotificationType type,
        String title,
        String message,
        String accountEmail,
        String guardianEmail,
        String patientPhone,
        String guardianPhone
) {}
