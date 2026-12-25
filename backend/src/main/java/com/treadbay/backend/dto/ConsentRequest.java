package com.treadbay.backend.dto;

import jakarta.validation.constraints.NotNull;

public record ConsentRequest(@NotNull Boolean agreed) {}
