package com.treadbay.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** The money taken in one day, week or month. Revenue leaves out sales tax; profit is revenue minus the cost of parts. */
public record RevenueRow(LocalDate start, int payments, BigDecimal revenue, BigDecimal tax, BigDecimal cost, BigDecimal profit) {

    public static RevenueRow empty(LocalDate start) {
        return new RevenueRow(start, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);
    }

    public RevenueRow plusPayment(BigDecimal amount, BigDecimal itsTax, BigDecimal itsCost) {
        BigDecimal itsRevenue = amount.subtract(itsTax);
        return new RevenueRow(start, payments + 1, revenue.add(itsRevenue), tax.add(itsTax), cost.add(itsCost),
            profit.add(itsRevenue).subtract(itsCost));
    }
}
