package com.treadbay.backend.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.treadbay.backend.model.BoardColumn;
import com.treadbay.backend.model.BoardPlacement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;

public record BoardDto(
    @NotNull @Size(max = 50, message = "can have at most {max} entries") List<@NotNull @Valid ColumnDto> columns,
    @NotNull List<@NotNull @Valid PlacementDto> placements
) {
    @JsonIgnore
    @AssertTrue(message = "Two columns can’t have the same name")
    public boolean isColumnNamesUnique() {
        return noRepeats(columns, column -> column.name() == null ? null : column.name().trim().toLowerCase());
    }

    @JsonIgnore
    @AssertTrue(message = "Two columns can’t have the same id")
    public boolean isColumnIdsUnique() {
        return noRepeats(columns, ColumnDto::id);
    }

    @JsonIgnore
    @AssertTrue(message = "A ticket can only be in one column")
    public boolean isTicketsUnique() {
        return noRepeats(placements, PlacementDto::ticketId);
    }

    // missing values are left to the other rules
    private static <T> boolean noRepeats(List<T> list, Function<T, ?> key) {
        if (list == null) return true;
        List<?> keys = list.stream().filter(Objects::nonNull).map(key).filter(Objects::nonNull).toList();
        return keys.stream().distinct().count() == keys.size();
    }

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
