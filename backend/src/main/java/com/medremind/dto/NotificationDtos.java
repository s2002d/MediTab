package com.medremind.dto;

import com.medremind.domain.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationResponse(
            Long id,
            Long patientId,
            NotificationType type,
            String title,
            String message,
            boolean read,
            LocalDateTime createdAt
    ) {}

    public record NotificationFeedResponse(
            long unreadCount,
            List<NotificationResponse> items
    ) {}

    public record PushConfigResponse(
            boolean enabled,
            String publicKey
    ) {}

    public record PushSubscriptionRequest(
            @NotBlank @Size(max = 1000) String endpoint,
            @NotNull Keys keys
    ) {
        public record Keys(
                @NotBlank @Size(max = 255) String p256dh,
                @NotBlank @Size(max = 255) String auth
        ) {}
    }

    public record PushUnsubscribeRequest(
            @NotBlank @Size(max = 1000) String endpoint
    ) {}
}
