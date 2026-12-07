package com.medremind.service;

import com.medremind.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.Set;

@Service
public class EmailSender {
    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);
    private final AppProperties properties;
    private final JavaMailSender mailSender;

    public EmailSender(AppProperties properties, JavaMailSender mailSender) {
        this.properties = properties;
        this.mailSender = mailSender;
    }

    public void sendForEvent(NotificationEvent event) {
        AppProperties.Mail mail = properties.mail();
        if (mail == null || !mail.enabled()) return;
        Set<String> recipients = new LinkedHashSet<>();
        add(recipients, event.accountEmail());
        add(recipients, event.guardianEmail());
        for (String recipient : recipients) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(mail.from());
                message.setTo(recipient);
                message.setSubject(event.title());
                message.setText(event.message());
                mailSender.send(message);
            } catch (Exception ex) {
                log.warn("Email dispatch failed with errorType={}", ex.getClass().getSimpleName());
            }
        }
    }

    private void add(Set<String> recipients, String email) {
        if (email != null && !email.isBlank()) recipients.add(email.trim());
    }
}
