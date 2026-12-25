package com.treadbay.backend.model;

import jakarta.persistence.Embeddable;
import java.math.BigDecimal;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One service on a ticket. Items (a list) and extra (an object) are JSON. */
@Embeddable
public record ServiceLine(String name, BigDecimal price,
    @JdbcTypeCode(SqlTypes.JSON) String items, @JdbcTypeCode(SqlTypes.JSON) String extra) {}
