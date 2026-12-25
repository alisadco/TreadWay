package com.treadbay.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record TagListRequest(@NotNull @Size(max = 10) List<@NotNull @Valid TagDto> tags) {}
