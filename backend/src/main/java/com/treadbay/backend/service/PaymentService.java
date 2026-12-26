package com.treadbay.backend.service;

import com.treadbay.backend.dto.PaymentRequest;
import com.treadbay.backend.dto.PaymentResponse;
import com.treadbay.backend.model.Ticket;
import com.treadbay.backend.model.TicketPayment;
import com.treadbay.backend.repository.TicketPaymentRepository;
import com.treadbay.backend.repository.TicketRepository;
import java.security.Principal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PaymentService {

    private final TicketRepository tickets;
    private final TicketPaymentRepository payments;
    private final BoardService board;
    private final ShopAccess access;

    public PaymentService(TicketRepository tickets, TicketPaymentRepository payments, BoardService board,
            ShopAccess access) {
        this.tickets = tickets;
        this.payments = payments;
        this.board = board;
        this.access = access;
    }

    public List<PaymentResponse> list(Long shopId, Long ticketId, Principal principal) {
        access.requireMember(shopId, principal);
        return tickets.findByIdAndShopId(ticketId, shopId)
            .map(ticket -> ticket.getPayments().stream().map(PaymentResponse::from).toList())
            .orElse(List.of());
    }

    public void pay(Long shopId, Long ticketId, PaymentRequest request, Principal principal) {
        access.requireMember(shopId, principal);
        // locking the ticket stops two people from paying the same balance
        Ticket ticket = tickets.findLockedByIdAndShopId(ticketId, shopId).orElseThrow(Errors::badRequest);
        if (request.amount().compareTo(ticket.balance()) > 0) {
            throw Errors.badRequest("The payment is more than what is still owed.");
        }
        payments.save(new TicketPayment(ticket, request.method(), request.amount()));
    }

    public void remove(Long shopId, Long ticketId, Long paymentId, Principal principal) {
        access.requireMember(shopId, principal);
        if (board.isInvoiced(shopId, ticketId)) {
            throw Errors.conflict("This ticket is in Invoice. Move it to another column first, then remove the payment.");
        }
        payments.deleteByIdAndTicketIdAndTicketShopId(paymentId, ticketId, shopId);
    }
}
