package com.treadbay.backend.service;

import com.treadbay.backend.dto.RevenueRow;
import com.treadbay.backend.model.ServiceLine;
import com.treadbay.backend.model.Ticket;
import com.treadbay.backend.model.TicketPayment;
import com.treadbay.backend.repository.PartUsedRepository;
import com.treadbay.backend.repository.PartUsedRepository.TicketCost;
import com.treadbay.backend.repository.TicketPaymentRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.Principal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final BigDecimal HUNDRED = new BigDecimal(100);

    private final TicketPaymentRepository payments;
    private final PartUsedRepository parts;
    private final ShopAccess access;
    private final JsonMapper json;

    public ReportService(TicketPaymentRepository payments, PartUsedRepository parts, ShopAccess access, JsonMapper json) {
        this.payments = payments;
        this.parts = parts;
        this.access = access;
        this.json = json;
    }

    /**
     * One row for each period up to the one that contains the end date, oldest first.
     * Money counts on the day it was paid, in the shop's time zone. A deposit carries its share of the ticket's
     * tax and part costs, so the payments of a ticket always add up to the whole ticket.
     */
    public List<RevenueRow> revenue(Long shopId, Period by, LocalDate end, ZoneId zone, Principal principal) {
        access.requireMember(shopId, principal);
        LocalDate last = by.startOf(end == null ? LocalDate.now(zone) : end);
        if (last.getYear() < 2000 || last.getYear() > 2100) throw Errors.badRequest();
        LocalDate first = by.move(last, 1 - by.shown);
        Instant from = first.atStartOfDay(zone).toInstant();
        Instant to = by.move(last, 1).atStartOfDay(zone).toInstant();

        Map<Long, BigDecimal> costs = parts.costOfPaidTickets(shopId, from, to).stream()
            .collect(Collectors.toMap(TicketCost::ticketId, TicketCost::cost));
        Map<LocalDate, RevenueRow> rows = new TreeMap<>();
        for (int i = 0; i < by.shown; i++) {
            LocalDate start = by.move(first, i);
            rows.put(start, RevenueRow.empty(start));
        }
        for (TicketPayment payment
                : payments.findByTicketShopIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(shopId, from, to)) {
            Ticket ticket = payment.getTicket();
            BigDecimal tax = share(payment, taxOf(ticket));
            BigDecimal cost = share(payment, costs.getOrDefault(ticket.getId(), BigDecimal.ZERO));
            LocalDate start = by.startOf(LocalDate.ofInstant(payment.getCreatedAt(), zone));
            rows.computeIfPresent(start, (day, row) -> row.plusPayment(payment.getAmount(), tax, cost));
        }
        return List.copyOf(rows.values());
    }

    // the part of a ticket's tax or cost that belongs to this payment
    private BigDecimal share(TicketPayment payment, BigDecimal whole) {
        Ticket ticket = payment.getTicket();
        // a ticket that was lowered after it was paid still counts everything that was taken
        BigDecimal full = ticket.getTotal().max(ticket.paid());
        return whole.multiply(payment.getAmount()).divide(full, 2, RoundingMode.HALF_UP);
    }

    private BigDecimal taxOf(Ticket ticket) {
        return ticket.getServices().stream().map(this::taxOf).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // a line's price includes tax, so the tax is what is left after the price before tax (see lineMath.js)
    private BigDecimal taxOf(ServiceLine line) {
        JsonNode extra = json.readTree(line.extra());
        if (number(extra, "rate").signum() == 0) return BigDecimal.ZERO;
        BigDecimal base = number(extra, "base");
        BigDecimal change = number(extra, "value");
        if (extra.path("percent").asBoolean(false)) change = base.multiply(change).divide(HUNDRED);
        boolean surcharge = extra.path("kind").asString("").equals("surcharge");
        BigDecimal net = (surcharge ? base.add(change) : base.subtract(change))
            .max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        return line.price().subtract(net).max(BigDecimal.ZERO);
    }

    private BigDecimal number(JsonNode extra, String field) {
        JsonNode value = extra.path(field);
        return value.isNumber() ? value.decimalValue() : BigDecimal.ZERO;
    }
}
