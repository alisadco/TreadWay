package com.treadbay.backend.repository;

import com.treadbay.backend.model.Vehicle;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VehicleRepository extends JpaRepository<Vehicle, Long>, JpaSpecificationExecutor<Vehicle> {

    Optional<Vehicle> findByIdAndShopId(Long id, Long shopId);

    Optional<Vehicle> findByShopIdAndVin(Long shopId, String vin);

    boolean existsByIdAndOwnersId(Long id, Long customerId);
}
