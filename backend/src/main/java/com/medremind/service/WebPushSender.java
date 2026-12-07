package com.medremind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medremind.config.AppProperties;
import com.medremind.domain.PushSubscription;
import com.medremind.repository.PushSubscriptionRepository;
import jakarta.annotation.PostConstruct;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Subscription;
import org.apache.http.HttpResponse;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.Security;
import java.util.List;
import java.util.Map;

@Service
public class WebPushSender {

    private static final Logger log = LoggerFactory.getLogger(WebPushSender.class);

    private final AppProperties appProperties;
    private final PushSubscriptionRepository pushSubscriptionRepository;
    private final ObjectMapper objectMapper;
    private PushService pushService;

    public WebPushSender(
            AppProperties appProperties,
            PushSubscriptionRepository pushSubscriptionRepository,
            ObjectMapper objectMapper
    ) {
        this.appProperties = appProperties;
        this.pushSubscriptionRepository = pushSubscriptionRepository;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void init() {
        if (!appProperties.push().isConfigured()) {
            return;
        }
        try {
            if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
                Security.addProvider(new BouncyCastleProvider());
            }
            pushService = new PushService(
                    appProperties.push().vapidPublicKey().trim(),
                    appProperties.push().vapidPrivateKey().trim(),
                    appProperties.push().vapidSubject().trim()
            );
        } catch (Exception ex) {
            log.warn("WebPush initialization failed with errorType={}", ex.getClass().getSimpleName());
            pushService = null;
        }
    }

    @Transactional
    public void sendToAccount(NotificationEvent event) {
        if (pushService == null) {
            return;
        }
        List<PushSubscription> subscriptions = pushSubscriptionRepository.findAllByAccountId(event.accountId());
        if (subscriptions.isEmpty()) {
            return;
        }

        String payload;
        try {
            payload = objectMapper.writeValueAsString(Map.of(
                    "notification", Map.of(
                            "title", event.title(),
                            "body", event.message(),
                            "data", Map.of(
                                    "type", event.type().name(),
                                    "patientId", event.patientId() != null ? event.patientId() : 0L
                            )
                    )
            ));
        } catch (Exception ex) {
            log.warn("WebPush serialization failed with errorType={}", ex.getClass().getSimpleName());
            return;
        }

        for (PushSubscription sub : subscriptions) {
            try {
                Subscription webPushSub = new Subscription(
                        sub.getEndpoint(),
                        new Subscription.Keys(sub.getP256dh(), sub.getAuth())
                );
                HttpResponse response = pushService.send(new nl.martijndwars.webpush.Notification(webPushSub, payload));
                int status = response.getStatusLine().getStatusCode();
                if (status == 404 || status == 410) {
                    pushSubscriptionRepository.delete(sub);
                }
            } catch (Exception ex) {
                log.warn("WebPush dispatch failed with errorType={}", ex.getClass().getSimpleName());
            }
        }
    }
}
