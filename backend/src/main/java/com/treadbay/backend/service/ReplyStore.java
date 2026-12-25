package com.treadbay.backend.service;

import com.treadbay.backend.model.Message;
import com.treadbay.backend.repository.MessageRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Saves each reply in its own transaction, so a duplicate can't undo or block the others. */
@Component
public class ReplyStore {

    private final MessageRepository messages;

    public ReplyStore(MessageRepository messages) {
        this.messages = messages;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveIfNew(Message reply) {
        if (!messages.existsBySid(reply.getSid())) messages.saveAndFlush(reply);
    }
}
