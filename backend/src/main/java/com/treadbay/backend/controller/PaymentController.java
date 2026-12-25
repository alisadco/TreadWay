package com.treadbay.backend.controller;

import com.treadbay.backend.dto.PaymentRequest;
import com.treadbay.backend.dto.PaymentResponse;
import com.treadbay.backend.service.PaymentService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/tickets/{ticketId}/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public List<PaymentResponse> list(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        return paymentService.list(shopId, ticketId, principal);
    }

    @PostMapping
    public void pay(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody PaymentRequest request, Principal principal) {
        paymentService.pay(shopId, ticketId, request, principal);
    }

    @PostMapping("/{paymentId}/delete")
    public void remove(@PathVariable Long shopId, @PathVariable Long ticketId,
            @PathVariable Long paymentId, Principal principal) {
        paymentService.remove(shopId, ticketId, paymentId, principal);
    }
}
