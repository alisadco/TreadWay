package com.treadbay.backend.repository;

import com.treadbay.backend.model.Message;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByShopIdAndPhoneOrderByCreatedAtAscIdAsc(Long shopId, String phone);

    Optional<Message> findFirstByShopIdAndPhoneAndInboundFalseOrderByCreatedAtAsc(Long shopId, String phone);

    boolean existsBySid(String sid);
}
