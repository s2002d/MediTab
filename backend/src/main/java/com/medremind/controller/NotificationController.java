package com.medremind.controller;

import com.medremind.dto.NotificationDtos.*;
import com.medremind.security.AuthenticatedAccount;
import com.medremind.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationFeedResponse list(@AuthenticationPrincipal AuthenticatedAccount account) {
        return notificationService.getFeed(account.id());
    }

    @PostMapping("/{notificationId}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @PathVariable Long notificationId
    ) {
        notificationService.markRead(account.id(), notificationId);
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal AuthenticatedAccount account) {
        notificationService.markAllRead(account.id());
    }

    @GetMapping("/push-config")
    public PushConfigResponse pushConfig() {
        return notificationService.getPushConfig();
    }

    @PostMapping("/push-subscriptions")
    @ResponseStatus(HttpStatus.CREATED)
    public void subscribe(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @Valid @RequestBody PushSubscriptionRequest request
    ) {
        notificationService.savePushSubscription(account.id(), request);
    }

    @DeleteMapping("/push-subscriptions")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsubscribe(
            @AuthenticationPrincipal AuthenticatedAccount account,
            @Valid @RequestBody PushUnsubscribeRequest request
    ) {
        notificationService.deletePushSubscription(account.id(), request.endpoint());
    }
}
