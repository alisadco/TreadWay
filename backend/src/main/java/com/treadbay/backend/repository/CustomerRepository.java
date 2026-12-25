package com.treadbay.backend.repository;

import com.treadbay.backend.model.Customer;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;

public interface CustomerRepository extends JpaRepository<Customer, Long>, JpaSpecificationExecutor<Customer> {

    Optional<Customer> findByIdAndShopId(Long id, Long shopId);

    /** Holds the customer until the transaction ends, so two people can't change it at once. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Customer> findLockedByIdAndShopId(Long id, Long shopId);
}
