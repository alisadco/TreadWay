package com.treadbay.backend.repository;

import com.treadbay.backend.model.TicketPayment;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketPaymentRepository extends JpaRepository<TicketPayment, Long> {
    void deleteByIdAndTicketIdAndTicketShopId(Long id, Long ticketId, Long shopId);

    @EntityGraph(attributePaths = "ticket")
    List<TicketPayment> findByTicketShopIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
        Long shopId, Instant from, Instant to);
}
