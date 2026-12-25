package com.treadbay.backend.dto;

import com.treadbay.backend.model.TicketTag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TagDto(
    @NotBlank @Size(max = 30) String name,
    @NotNull @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "must look like #1d4ed8") String color
) {
    public static TagDto from(TicketTag tag) {
        return new TagDto(tag.name(), tag.color());
    }

    public TicketTag toTag() {
        return new TicketTag(name.trim(), color);
    }
}
