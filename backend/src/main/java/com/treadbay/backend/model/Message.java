package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.time.Instant;

/** A text message to or from a customer. Sid is Twilio's id for it. */
@Entity
@Table(name = "messages")
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "shop_id")
    private Long shopId;

    private String phone;

    private boolean inbound;

    private String body;

    private String sid;

    @Column(name = "created_at")
    private Instant createdAt;

    protected Message() {}

    public Message(Long shopId, String phone, boolean inbound, String body, String sid, Instant createdAt) {
        this.shopId = shopId;
        this.phone = phone;
        this.inbound = inbound;
        this.body = body;
        this.sid = sid;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getPhone() { return phone; }
    public boolean isInbound() { return inbound; }
    public String getBody() { return body; }
    public String getSid() { return sid; }
    public Instant getCreatedAt() { return createdAt; }
}
