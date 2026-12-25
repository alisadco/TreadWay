package com.treadbay.backend.repository;

import com.treadbay.backend.model.ShopProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShopProfileRepository extends JpaRepository<ShopProfile, Long> {
}
