package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "ticket_payments")
public class TicketPayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id")
    private Ticket ticket;

    private String method;

    private BigDecimal amount;

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    protected TicketPayment() {}

    public TicketPayment(Ticket ticket, String method, BigDecimal amount) {
        this.ticket = ticket;
        this.method = method;
        this.amount = amount;
    }

    public Long getId() { return id; }
    public Ticket getTicket() { return ticket; }
    public String getMethod() { return method; }
    public BigDecimal getAmount() { return amount; }
    public Instant getCreatedAt() { return createdAt; }
}
