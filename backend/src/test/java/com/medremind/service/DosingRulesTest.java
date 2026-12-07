package com.medremind.service;

import com.medremind.domain.Dose;
import com.medremind.domain.DoseStatus;
import com.medremind.domain.DoseTimeliness;
import com.medremind.dto.DashboardDtos.AdherenceDay;
import com.medremind.exception.ApiException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DosingRulesTest {

    @Test
    void evaluateTimelinessReturnsOnTimeWithin60Minutes() {
        LocalDateTime scheduled = LocalDateTime.of(2026, 12, 7, 8, 0);

        assertThat(DosingRules.evaluateTimeliness(scheduled, scheduled.minusMinutes(90)))
                .isEqualTo(DoseTimeliness.ON_TIME);
        assertThat(DosingRules.evaluateTimeliness(scheduled, scheduled))
                .isEqualTo(DoseTimeliness.ON_TIME);
        assertThat(DosingRules.evaluateTimeliness(scheduled, scheduled.plusMinutes(60)))
                .isEqualTo(DoseTimeliness.ON_TIME);
    }

    @Test
    void evaluateTimelinessReturnsLateAfter60Minutes() {
        LocalDateTime scheduled = LocalDateTime.of(2026, 12, 7, 8, 0);

        assertThat(DosingRules.evaluateTimeliness(scheduled, scheduled.plusMinutes(61)))
                .isEqualTo(DoseTimeliness.LATE);
    }

    @Test
    void validateCanTakeDoseRejectsMoreThanTwoHoursEarlyAndAllowsExactlyTwoHours() {
        LocalDateTime scheduled = LocalDateTime.of(2026, 12, 7, 20, 0);

        assertThatThrownBy(() -> DosingRules.validateCanTakeDose(
                DoseStatus.PENDING, scheduled, scheduled.minusMinutes(121)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("2 hours early");

        DosingRules.validateCanTakeDose(DoseStatus.PENDING, scheduled, scheduled.minusMinutes(120));
    }

    @Test
    void validateCanTakeDoseRejectsAlreadyTaken() {
        LocalDateTime scheduled = LocalDateTime.of(2026, 12, 7, 8, 0);

        assertThatThrownBy(() -> DosingRules.validateCanTakeDose(
                DoseStatus.TAKEN, scheduled, scheduled))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("already been marked as taken");
    }

    @Test
    void overdueAndUndoStatusFollow60MinuteRule() {
        LocalDateTime scheduled = LocalDateTime.of(2026, 12, 7, 8, 0);

        assertThat(DosingRules.isOverdue(scheduled, scheduled.plusMinutes(60))).isFalse();
        assertThat(DosingRules.isOverdue(scheduled, scheduled.plusMinutes(61))).isTrue();

        assertThat(DosingRules.statusOnUndo(scheduled, scheduled.minusMinutes(15))).isEqualTo(DoseStatus.PENDING);
        assertThat(DosingRules.statusOnUndo(scheduled, scheduled.plusMinutes(10))).isEqualTo(DoseStatus.DUE);
        assertThat(DosingRules.statusOnUndo(scheduled, scheduled.plusMinutes(65))).isEqualTo(DoseStatus.MISSED);
    }

    @Test
    void stockForecastCalculatesDaysLeftAndLowStockWarnings() {
        LocalDate today = LocalDate.of(2026, 12, 7);

        // 10 tablets, 1 tablet x 2 times/day = 2/day -> 5 days left -> low stock warning (<= 5)
        DosingRules.StockForecast fiveDays = DosingRules.calculateStockForecast(10, 1, 2, today, null);
        assertThat(fiveDays.daysLeft()).isEqualTo(5);
        assertThat(fiveDays.stockRunOutDate()).isEqualTo(LocalDate.of(2026, 12, 12));
        assertThat(fiveDays.lowStockWarning()).isTrue();
        assertThat(fiveDays.lowByDaysThreshold()).isTrue();

        // 20 tablets, 2/day -> 10 days left (Dec 17), channelling on Dec 20 -> runs out before channelling
        DosingRules.StockForecast beforeChannelling = DosingRules.calculateStockForecast(
                20, 1, 2, today, LocalDate.of(2026, 12, 20));
        assertThat(beforeChannelling.daysLeft()).isEqualTo(10);
        assertThat(beforeChannelling.lowStockWarning()).isTrue();
        assertThat(beforeChannelling.runsOutBeforeChannelling()).isTrue();

        // 30 tablets, 2/day -> 15 days left (Dec 22), channelling on Dec 20 -> no warning
        DosingRules.StockForecast healthy = DosingRules.calculateStockForecast(
                30, 1, 2, today, LocalDate.of(2026, 12, 20));
        assertThat(healthy.daysLeft()).isEqualTo(15);
        assertThat(healthy.lowStockWarning()).isFalse();
    }

    @Test
    void adherenceExcludesPendingAndDueDoses() {
        LocalDate today = LocalDate.of(2026, 12, 7);
        LocalDate start = today.minusDays(6);

        Dose taken = dose(today.atTime(8, 0), DoseStatus.TAKEN);
        Dose pending = dose(today.atTime(20, 0), DoseStatus.PENDING);
        Dose due = dose(today.atTime(14, 0), DoseStatus.DUE);
        Dose missedYesterday = dose(today.minusDays(1).atTime(8, 0), DoseStatus.MISSED);
        Dose takenYesterday = dose(today.minusDays(1).atTime(20, 0), DoseStatus.TAKEN);

        List<AdherenceDay> series = DashboardService.buildAdherenceSeries(
                start, today, List.of(taken, pending, due, missedYesterday, takenYesterday));

        assertThat(series).hasSize(7);
        AdherenceDay todayStats = series.get(6);
        assertThat(todayStats.takenCount()).isEqualTo(1);
        assertThat(todayStats.pendingCount()).isEqualTo(2);
        assertThat(todayStats.adherencePercent()).isEqualTo(100);

        AdherenceDay yesterdayStats = series.get(5);
        assertThat(yesterdayStats.adherencePercent()).isEqualTo(50);

        AdherenceDay earlierDay = series.get(0);
        assertThat(earlierDay.adherencePercent()).isNull();
    }

    private Dose dose(LocalDateTime scheduledAt, DoseStatus status) {
        Dose dose = new Dose();
        dose.setScheduledAt(scheduledAt);
        dose.setStatus(status);
        return dose;
    }
}
