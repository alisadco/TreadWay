package com.treadbay.backend.repository;

import com.treadbay.backend.model.TicketPayment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketPaymentRepository extends JpaRepository<TicketPayment, Long> {
    void deleteByIdAndTicketIdAndTicketShopId(Long id, Long ticketId, Long shopId);
}
