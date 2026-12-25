package com.treadbay.backend.repository;

import com.treadbay.backend.model.PartUsed;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface PartUsedRepository extends Repository<PartUsed, PartUsed.Key> {

    record TicketCost(Long ticketId, BigDecimal cost) {}

    /** What the parts cost on every ticket that got a payment in this time. */
    @Query("""
        select new com.treadbay.backend.repository.PartUsedRepository$TicketCost(p.key.ticketId, sum(p.qty * p.cost))
        from PartUsed p
        where p.key.ticketId in (select pay.ticket.id from TicketPayment pay
            where pay.ticket.shop.id = :shopId and pay.createdAt >= :from and pay.createdAt < :to)
        group by p.key.ticketId""")
    List<TicketCost> costOfPaidTickets(Long shopId, Instant from, Instant to);
}
