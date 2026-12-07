package com.medremind.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medremind.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

@Service
public class SmsSender {

    private static final Logger log = LoggerFactory.getLogger(SmsSender.class);

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public SmsSender(AppProperties appProperties, ObjectMapper objectMapper) {
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public void sendForEvent(NotificationEvent event) {
        AppProperties.Sms sms = appProperties.sms();
        if (sms == null || !sms.enabled()) {
            return;
        }

        Set<String> recipients = new LinkedHashSet<>();
        addIfPresent(recipients, event.patientPhone());
        addIfPresent(recipients, event.guardianPhone());
        if (recipients.isEmpty()) {
            return;
        }

        String text = event.title() + ": " + event.message();
        for (String phone : recipients) {
            try {
                if ("twilio".equalsIgnoreCase(sms.provider())) {
                    sendViaTwilio(sms, phone, text);
                } else {
                    sendViaWebhook(sms, phone, text);
                }
            } catch (Exception ex) {
                log.warn("SMS dispatch failed with errorType={}", ex.getClass().getSimpleName());
            }
        }
    }

    private void sendViaWebhook(AppProperties.Sms sms, String phone, String text) throws Exception {
        if (sms.webhookUrl() == null || sms.webhookUrl().isBlank()) {
            return;
        }
        String body = objectMapper.writeValueAsString(Map.of("to", phone, "message", text));
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(sms.webhookUrl().trim()))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .POST(HttpRequest.BodyPublishers.ofString(body));
        if (sms.webhookAuthHeader() != null && !sms.webhookAuthHeader().isBlank()) {
            builder.header("Authorization", sms.webhookAuthHeader().trim());
        }
        HttpResponse<Void> response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.discarding());
        if (response.statusCode() >= 400) {
            log.warn("SMS webhook returned non-success status={}", response.statusCode());
        }
    }

    private void sendViaTwilio(AppProperties.Sms sms, String phone, String text) throws Exception {
        if (isBlank(sms.twilioAccountSid()) || isBlank(sms.twilioAuthToken()) || isBlank(sms.twilioFromNumber())) {
            return;
        }
        String url = "https://api.twilio.com/2010-04-01/Accounts/" + sms.twilioAccountSid().trim() + "/Messages.json";
        String form = "To=" + encode(phone)
                + "&From=" + encode(sms.twilioFromNumber().trim())
                + "&Body=" + encode(text);
        String creds = sms.twilioAccountSid().trim() + ":" + sms.twilioAuthToken().trim();
        String basicAuth = Base64.getEncoder().encodeToString(creds.getBytes(StandardCharsets.UTF_8));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Basic " + basicAuth)
                .header("Content-Type", MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<Void> response = httpClient.send(request, HttpResponse.BodyHandlers.discarding());
        if (response.statusCode() >= 400) {
            log.warn("Twilio SMS returned non-success status={}", response.statusCode());
        }
    }

    private void addIfPresent(Set<String> recipients, String phone) {
        if (phone != null && !phone.isBlank()) {
            recipients.add(phone.trim());
        }
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
