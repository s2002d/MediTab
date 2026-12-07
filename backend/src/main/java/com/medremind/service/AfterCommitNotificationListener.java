package com.medremind.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class AfterCommitNotificationListener {

    private final WebPushSender webPushSender;
    private final SmsSender smsSender;
    private final EmailSender emailSender;

    public AfterCommitNotificationListener(WebPushSender webPushSender, SmsSender smsSender, EmailSender emailSender) {
        this.webPushSender = webPushSender;
        this.smsSender = smsSender;
        this.emailSender = emailSender;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onNotificationCreated(NotificationEvent event) {
        webPushSender.sendToAccount(event);
        smsSender.sendForEvent(event);
        emailSender.sendForEvent(event);
    }
}
