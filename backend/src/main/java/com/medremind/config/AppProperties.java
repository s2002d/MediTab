package com.medremind.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.ZoneId;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String timezone,
        String corsOrigin,
        int tokenTtlDays,
        Anthropic anthropic,
        Push push,
        Sms sms,
        Mail mail
) {
    public ZoneId zoneId() {
        return ZoneId.of(timezone != null && !timezone.isBlank() ? timezone : "Asia/Colombo");
    }

    public record Anthropic(String apiKey, String model, String baseUrl) {}

    public record Push(String vapidPublicKey, String vapidPrivateKey, String vapidSubject) {
        public boolean isConfigured() {
            return vapidPublicKey != null && !vapidPublicKey.isBlank()
                    && vapidPrivateKey != null && !vapidPrivateKey.isBlank();
        }
    }

    public record Sms(
            boolean enabled,
            String provider,
            String webhookUrl,
            String webhookAuthHeader,
            String twilioAccountSid,
            String twilioAuthToken,
            String twilioFromNumber
    ) {}

    public record Mail(boolean enabled, String from) {}
}
