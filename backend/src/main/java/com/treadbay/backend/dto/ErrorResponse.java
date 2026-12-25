package com.treadbay.backend.dto;

import java.util.Map;

/** What the browser gets when a request is refused. Fields maps each bad field to its problem. */
public record ErrorResponse(String message, Map<String, String> fields) {}
