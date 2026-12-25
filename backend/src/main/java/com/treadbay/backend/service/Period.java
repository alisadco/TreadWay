package com.treadbay.backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

/** How a report is divided, and how many of them it shows. */
public enum Period {
    DAY(ChronoUnit.DAYS, 30),
    WEEK(ChronoUnit.WEEKS, 12),
    MONTH(ChronoUnit.MONTHS, 12);

    final int shown;
    private final ChronoUnit unit;

    Period(ChronoUnit unit, int shown) {
        this.unit = unit;
        this.shown = shown;
    }

    /** The first day of the period this date is in. Weeks start on Monday. */
    LocalDate startOf(LocalDate date) {
        return switch (this) {
            case DAY -> date;
            case WEEK -> date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTH -> date.withDayOfMonth(1);
        };
    }

    LocalDate move(LocalDate start, int periods) {
        return start.plus(periods, unit);
    }
}
