package com.treadbay.backend.model;

import jakarta.persistence.Embeddable;

@Embeddable
public record TicketTag(String name, String color) {}
