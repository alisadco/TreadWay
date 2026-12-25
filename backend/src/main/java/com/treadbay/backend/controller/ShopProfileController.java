package com.treadbay.backend.controller;

import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}/profile")
public class ShopProfileController {

    public record Profile(@Size(max = 30) String phone, @Size(max = 200) String address,
        @Size(max = 3000000) @Pattern(regexp = "|data:image/png;base64,[A-Za-z0-9+/=]+") String logo,
        @DecimalMin("0") @DecimalMax("30") @Digits(integer = 2, fraction = 3) java.math.BigDecimal taxRate,
        Boolean taxLabor) {}

    private final JdbcTemplate db;
    private final UserRepository users;

    public ShopProfileController(JdbcTemplate db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    @GetMapping
    public Map<String, Object> get(@PathVariable Long shopId, Principal principal) {
        requireMember(shopId, principal);
        return db.queryForMap("SELECT name, coalesce(phone, '') AS phone, coalesce(address, '') AS address, "
            + "coalesce(logo, '') AS logo, "
            + "tax_rate AS \"taxRate\", tax_labor AS \"taxLabor\" FROM shops WHERE id = ?", shopId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody Profile p, Principal principal) {
        requireMember(shopId, principal);
        db.update("UPDATE shops SET phone = ?, address = ?, logo = ?, "
            + "tax_rate = coalesce(?, tax_rate), tax_labor = coalesce(?, tax_labor) WHERE id = ?",
            p.phone(), p.address(), p.logo(), p.taxRate(), p.taxLabor(), shopId);
    }

    private void requireMember(Long shopId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
