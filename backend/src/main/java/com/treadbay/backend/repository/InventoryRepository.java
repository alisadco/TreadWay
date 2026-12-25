package com.treadbay.backend.repository;

import com.treadbay.backend.model.InventoryItem;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findByShopId(Long shopId, Sort sort);

    Optional<InventoryItem> findByIdAndShopId(Long id, Long shopId);

    void deleteByIdAndShopId(Long id, Long shopId);
}
