package com.treadbay.backend.repository;

import com.treadbay.backend.model.BoardPlacement;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardPlacementRepository extends JpaRepository<BoardPlacement, BoardPlacement.Key> {
    List<BoardPlacement> findByKeyShopIdOrderByPosition(Long shopId);

    boolean existsByKeyShopIdAndKeyTicketIdAndColumnId(Long shopId, Long ticketId, String columnId);

    void deleteByKeyShopIdAndKeyTicketId(Long shopId, Long ticketId);
}
