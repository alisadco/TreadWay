package com.treadbay.backend.dto;

import com.treadbay.backend.model.Customer;
import com.treadbay.backend.model.Ticket;
import com.treadbay.backend.model.Vehicle;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

public record TicketResponse(Long id, Long customerId, Long vehicleId, String car, String customerName,
    String phone, String service, BigDecimal price, String plate, Integer odoIn, Integer odoOut, String date,
    List<TagDto> tags, BigDecimal paid) {
    public static TicketResponse from(Ticket t) {
        Customer customer = t.getCustomer();
        Vehicle vehicle = t.getVehicle();
        return new TicketResponse(t.getId(),
            customer == null ? null : customer.getId(),
            vehicle == null ? null : vehicle.getId(),
            vehicle == null ? "" : vehicle.describe(),
            customer == null ? null : customer.getName(),
            customer == null ? null : customer.getPhone(),
            t.getDescription(), t.getTotal(),
            vehicle == null ? null : vehicle.fullPlate(),
            t.getOdoIn(), t.getOdoOut(),
            LocalDate.ofInstant(t.getCreatedAt(), ZoneId.systemDefault()).toString(),
            t.getTags().stream().map(TagDto::from).toList(), t.paid());
    }
}
