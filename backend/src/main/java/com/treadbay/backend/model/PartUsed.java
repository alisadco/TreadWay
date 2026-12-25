package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import org.hibernate.annotations.Immutable;

/** An inventory part on a ticket, with its cost at the time. The database keeps this table itself (see V13). */
@Entity
@Immutable
@Table(name = "stock_used")
public class PartUsed {

    @Embeddable
    public record Key(@Column(name = "ticket_id") Long ticketId, @Column(name = "item_id") Long itemId) {}

    @EmbeddedId
    private Key key;

    private BigDecimal qty;

    private BigDecimal cost;
}
