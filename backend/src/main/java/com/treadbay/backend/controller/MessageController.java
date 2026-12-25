package com.treadbay.backend.controller;

import com.treadbay.backend.dto.ConsentRequest;
import com.treadbay.backend.dto.ConversationResponse;
import com.treadbay.backend.dto.MessageRequest;
import com.treadbay.backend.service.MessageService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/customers/{customerId}")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping("/messages")
    public ConversationResponse conversation(@PathVariable Long shopId, @PathVariable Long customerId,
            Principal principal) {
        return messageService.conversation(shopId, customerId, principal);
    }

    @PostMapping("/consent")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setConsent(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody ConsentRequest request, Principal principal) {
        messageService.setConsent(shopId, customerId, request, principal);
    }

    // problems come back as {"error": ...} so the chat can show them
    @PostMapping("/messages")
    public Map<String, String> send(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody MessageRequest request, Principal principal) {
        return Map.of("error", messageService.send(shopId, customerId, request, principal));
    }
}
