package com.treadbay.backend.repository;

import com.treadbay.backend.model.Ticket;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findByShopIdOrderByCreatedAtDesc(Long shopId);
}
