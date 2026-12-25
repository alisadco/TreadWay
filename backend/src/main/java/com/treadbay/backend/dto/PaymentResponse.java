package com.treadbay.backend.dto;

import com.treadbay.backend.model.TicketPayment;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;

public record PaymentResponse(Long id, String method, BigDecimal amount, String date) {
    public static PaymentResponse from(TicketPayment p) {
        return new PaymentResponse(p.getId(), p.getMethod(), p.getAmount(),
            LocalDate.ofInstant(p.getCreatedAt(), ZoneId.systemDefault()).toString());
    }
}
