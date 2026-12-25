package com.treadbay.backend.dto;

import java.util.List;

public record ConversationResponse(List<MessageResponse> messages, boolean consent, boolean configured,
    String warning) {}
