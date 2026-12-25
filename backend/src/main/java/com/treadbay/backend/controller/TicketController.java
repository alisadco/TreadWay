package com.treadbay.backend.controller;

import com.treadbay.backend.dto.ServiceLineDto;
import com.treadbay.backend.dto.TagListRequest;
import com.treadbay.backend.dto.TicketResponse;
import com.treadbay.backend.dto.TicketUpdateRequest;
import com.treadbay.backend.service.TicketService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public List<TicketResponse> list(@PathVariable Long shopId, @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long vehicleId, Principal principal) {
        return ticketService.list(shopId, customerId, vehicleId, principal);
    }

    @PostMapping
    public Map<String, Long> create(@PathVariable Long shopId, Principal principal) {
        return Map.of("id", ticketService.create(shopId, principal));
    }

    @PostMapping("/{ticketId}")
    public void update(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody TicketUpdateRequest request, Principal principal) {
        ticketService.update(shopId, ticketId, request, principal);
    }

    @PostMapping("/{ticketId}/tags")
    public void saveTags(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody TagListRequest request, Principal principal) {
        ticketService.saveTags(shopId, ticketId, request, principal);
    }

    @GetMapping("/{ticketId}/services")
    public List<ServiceLineDto> services(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        return ticketService.services(shopId, ticketId, principal);
    }

    @PostMapping("/{ticketId}/delete")
    public void delete(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        ticketService.delete(shopId, ticketId, principal);
    }
}
