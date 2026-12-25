package com.treadbay.backend.dto;

import com.treadbay.backend.model.Message;
import java.time.ZoneOffset;

public record MessageResponse(Long id, boolean inbound, String body, String date) {
    public static MessageResponse from(Message m) {
        return new MessageResponse(m.getId(), m.isInbound(), m.getBody(),
            m.getCreatedAt().atOffset(ZoneOffset.UTC).toString());
    }
}
