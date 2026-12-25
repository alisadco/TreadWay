package com.treadbay.backend.model;

import jakarta.persistence.Embeddable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A ready-made service the shop can add to a ticket. Items is a JSON list. */
@Embeddable
public record CannedService(String name, @JdbcTypeCode(SqlTypes.JSON) String items) {}
