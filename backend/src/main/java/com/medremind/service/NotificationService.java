package com.medremind.service;

import com.medremind.config.AppProperties;
import com.medremind.domain.*;
import com.medremind.dto.NotificationDtos.*;
import com.medremind.exception.ApiException;
import com.medremind.repository.AccountRepository;
import com.medremind.repository.NotificationRepository;
import com.medremind.repository.PushSubscriptionRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final PushSubscriptionRepository pushSubscriptionRepository;
    private final AccountRepository accountRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final AppProperties appProperties;
    private final Clock clock;

    public NotificationService(
            NotificationRepository notificationRepository,
            PushSubscriptionRepository pushSubscriptionRepository,
            AccountRepository accountRepository,
            ApplicationEventPublisher eventPublisher,
            AppProperties appProperties,
            Clock clock
    ) {
        this.notificationRepository = notificationRepository;
        this.pushSubscriptionRepository = pushSubscriptionRepository;
        this.accountRepository = accountRepository;
        this.eventPublisher = eventPublisher;
        this.appProperties = appProperties;
        this.clock = clock;
    }

    @Transactional
    public void createAndPublish(
            Account account,
            Patient patient,
            NotificationType type,
            String title,
            String message
    ) {
        LocalDateTime now = LocalDateTime.now(clock);
        Notification notification = new Notification();
        notification.setAccount(account);
        notification.setPatient(patient);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setRead(false);
        notification.setCreatedAt(now);
        notificationRepository.save(notification);

        eventPublisher.publishEvent(new NotificationEvent(
                account.getId(),
                patient != null ? patient.getId() : null,
                type,
                title,
                message,
                account.getEmail(),
                patient != null ? patient.getGuardianEmail() : null,
                patient != null ? patient.getPatientPhone() : null,
                patient != null ? patient.getGuardianPhone() : null
        ));
    }

    @Transactional(readOnly = true)
    public NotificationFeedResponse getFeed(Long accountId) {
        long unread = notificationRepository.countByAccountIdAndReadFalse(accountId);
        List<NotificationResponse> items = notificationRepository.findTop100ByAccountIdOrderByIdDesc(accountId)
                .stream()
                .map(n -> new NotificationResponse(
                        n.getId(),
                        n.getPatient() != null ? n.getPatient().getId() : null,
                        n.getType(),
                        n.getTitle(),
                        n.getMessage(),
                        n.isRead(),
                        n.getCreatedAt()
                ))
                .toList();
        return new NotificationFeedResponse(unread, items);
    }

    @Transactional
    public void markRead(Long accountId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndAccountId(notificationId, accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found."));
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead(Long accountId) {
        notificationRepository.markAllReadByAccountId(accountId);
    }

    public PushConfigResponse getPushConfig() {
        boolean enabled = appProperties.push().isConfigured();
        return new PushConfigResponse(enabled, enabled ? appProperties.push().vapidPublicKey().trim() : "");
    }

    @Transactional
    public void savePushSubscription(Long accountId, PushSubscriptionRequest request) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));
        PushSubscription sub = pushSubscriptionRepository
                .findByAccountIdAndEndpoint(accountId, request.endpoint().trim())
                .orElseGet(PushSubscription::new);
        sub.setAccount(account);
        sub.setEndpoint(request.endpoint().trim());
        sub.setP256dh(request.keys().p256dh().trim());
        sub.setAuth(request.keys().auth().trim());
        if (sub.getCreatedAt() == null) {
            sub.setCreatedAt(LocalDateTime.now(clock));
        }
        pushSubscriptionRepository.save(sub);
    }

    @Transactional
    public void deletePushSubscription(Long accountId, String endpoint) {
        pushSubscriptionRepository.deleteByAccountIdAndEndpoint(accountId, endpoint.trim());
    }
}
