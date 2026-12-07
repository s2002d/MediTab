package com.medremind.service;

import com.medremind.domain.DoseStatus;
import com.medremind.domain.DoseTimeliness;
import com.medremind.exception.ApiException;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class DosingRules {

    public static final int MAX_EARLY_MINUTES = 120;
    public static final int ON_TIME_GRACE_MINUTES = 60;
    public static final int LOW_STOCK_DAYS_THRESHOLD = 5;

    private DosingRules() {}

    public static void validateCanTakeDose(DoseStatus currentStatus, LocalDateTime scheduledAt, LocalDateTime now) {
        if (currentStatus == DoseStatus.TAKEN) {
            throw new ApiException(HttpStatus.CONFLICT, "This dose has already been marked as taken.");
        }
        if (now.isBefore(scheduledAt.minusMinutes(MAX_EARLY_MINUTES))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A dose cannot be taken more than 2 hours early.");
        }
    }

    public static DoseTimeliness evaluateTimeliness(LocalDateTime scheduledAt, LocalDateTime takenAt) {
        if (takenAt.isAfter(scheduledAt.plusMinutes(ON_TIME_GRACE_MINUTES))) {
            return DoseTimeliness.LATE;
        }
        return DoseTimeliness.ON_TIME;
    }

    public static boolean isOverdue(LocalDateTime scheduledAt, LocalDateTime now) {
        return now.isAfter(scheduledAt.plusMinutes(ON_TIME_GRACE_MINUTES));
    }

    public static DoseStatus statusOnUndo(LocalDateTime scheduledAt, LocalDateTime now) {
        if (now.isAfter(scheduledAt.plusMinutes(ON_TIME_GRACE_MINUTES))) {
            return DoseStatus.MISSED;
        }
        if (!now.isBefore(scheduledAt)) {
            return DoseStatus.DUE;
        }
        return DoseStatus.PENDING;
    }

    public static StockForecast calculateStockForecast(
            int tabletsInStock,
            int tabletsPerDose,
            int dosesPerDay,
            LocalDate today,
            LocalDate nextChannellingDate
    ) {
        int dailyTablets = Math.max(0, tabletsPerDose) * Math.max(0, dosesPerDay);
        int daysLeft = dailyTablets <= 0 ? 0 : Math.max(0, tabletsInStock) / dailyTablets;
        LocalDate runOutDate = today.plusDays(daysLeft);
        boolean lowByDays = daysLeft <= LOW_STOCK_DAYS_THRESHOLD;
        boolean runsOutBeforeChannelling = nextChannellingDate != null && runOutDate.isBefore(nextChannellingDate);
        return new StockForecast(daysLeft, runOutDate, lowByDays || runsOutBeforeChannelling, lowByDays, runsOutBeforeChannelling);
    }

    public record StockForecast(
            int daysLeft,
            LocalDate stockRunOutDate,
            boolean lowStockWarning,
            boolean lowByDaysThreshold,
            boolean runsOutBeforeChannelling
    ) {}
}
