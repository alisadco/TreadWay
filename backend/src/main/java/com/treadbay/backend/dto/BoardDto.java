package com.treadbay.backend.dto;

import com.treadbay.backend.model.BoardColumn;
import com.treadbay.backend.model.BoardPlacement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record BoardDto(@NotNull List<@Valid ColumnDto> columns, @NotNull List<@Valid PlacementDto> placements) {

    public record ColumnDto(@NotBlank @Size(max = 36) String id, @NotBlank @Size(max = 30) String name) {
        public static ColumnDto from(BoardColumn column) {
            return new ColumnDto(column.getColumnId(), column.getName());
        }
    }

    public record PlacementDto(@NotNull Long ticketId, @NotBlank @Size(max = 36) String columnId) {
        public static PlacementDto from(BoardPlacement placement) {
            return new PlacementDto(placement.getTicketId(), placement.getColumnId());
        }
    }
}
