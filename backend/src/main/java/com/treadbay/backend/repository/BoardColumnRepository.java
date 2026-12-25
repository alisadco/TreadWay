package com.treadbay.backend.repository;

import com.treadbay.backend.model.BoardColumn;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardColumnRepository extends JpaRepository<BoardColumn, BoardColumn.Key> {
    List<BoardColumn> findByKeyShopIdOrderByPosition(Long shopId);
}
