package com.treadbay.backend.repository;

import com.treadbay.backend.model.Ticket;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;

public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {
    Optional<Ticket> findByIdAndShopId(Long id, Long shopId);

    /** Holds the ticket until the transaction ends, so two people can't change it at once. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Ticket> findLockedByIdAndShopId(Long id, Long shopId);

    boolean existsByShopIdAndIdIn(Long shopId, Collection<Long> ids);

    @Override
    @EntityGraph(attributePaths = {"customer", "vehicle"})
    List<Ticket> findAll(Specification<Ticket> filter, Sort sort);
}
