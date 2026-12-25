package com.treadbay.backend.controller;

import com.treadbay.backend.service.ShopAccess;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}/services")
public class ServiceController {

    public record Service(@NotBlank @Size(max = 200) String name, @NotNull @Size(max = 20000) String items) {}

    public record Catalog(@NotNull @Size(max = 200) List<@NotNull @Valid Service> services) {}

    private final JdbcTemplate db;
    private final ShopAccess access;

    public ServiceController(JdbcTemplate db, ShopAccess access) {
        this.db = db;
        this.access = access;
    }

    @GetMapping
    public List<Service> list(@PathVariable Long shopId, Principal principal) {
        access.requireMember(shopId, principal);
        return db.query("SELECT name, items FROM shop_services WHERE shop_id = ? ORDER BY position",
            (rs, row) -> new Service(rs.getString("name"), rs.getString("items")),
            shopId);
    }

    // replaces the shop's whole list
    @PostMapping
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody Catalog catalog, Principal principal) {
        access.requireMember(shopId, principal);
        db.update("DELETE FROM shop_services WHERE shop_id = ?", shopId);
        int position = 0;
        for (Service s : catalog.services()) {
            db.update("INSERT INTO shop_services (shop_id, position, name, items) VALUES (?, ?, ?, ?::jsonb)",
                shopId, position++, s.name().trim(), s.items());
        }
    }
}
