package com.treadbay.backend.model;

import jakarta.persistence.*;

@Entity
@Table(name = "board_columns")
public class BoardColumn {

    @Embeddable
    public record Key(@Column(name = "shop_id") Long shopId, @Column(name = "id") String columnId) {}

    @EmbeddedId
    private Key key;

    private String name;

    private int position;

    protected BoardColumn() {}

    public BoardColumn(Long shopId, String columnId, String name, int position) {
        this.key = new Key(shopId, columnId);
        this.name = name;
        this.position = position;
    }

    public String getColumnId() { return key.columnId(); }
    public String getName() { return name; }
    public int getPosition() { return position; }
}
