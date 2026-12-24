package com.treadbay.backend.repository;

import com.treadbay.backend.model.Shop;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShopRepository extends JpaRepository<Shop, Long> {
    Optional<Shop> findByJoinCode(String joinCode);
}
