package com.treadbay.backend.model;

import jakarta.persistence.*;

/** Which board column a ticket sits in. */
@Entity
@Table(name = "board_placements")
public class BoardPlacement {

    @Embeddable
    public record Key(@Column(name = "shop_id") Long shopId, @Column(name = "ticket_id") Long ticketId) {}

    @EmbeddedId
    private Key key;

    @Column(name = "column_id")
    private String columnId;

    private int position;

    protected BoardPlacement() {}

    public BoardPlacement(Long shopId, Long ticketId, String columnId, int position) {
        this.key = new Key(shopId, ticketId);
        this.columnId = columnId;
        this.position = position;
    }

    public Long getTicketId() { return key.ticketId(); }
    public String getColumnId() { return columnId; }
    public int getPosition() { return position; }
}
