package com.treadbay.backend.controller;

import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}/inventory")
public class InventoryController {

    public record Item(Long id, @NotBlank @Size(max = 200) String name,
        @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal price,
        @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal cost,
        @NotNull @Digits(integer = 8, fraction = 2) BigDecimal quantity,
        @NotNull @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal minQty,
        @NotNull @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal maxQty) {}

    private final JdbcTemplate db;
    private final UserRepository users;

    public InventoryController(JdbcTemplate db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    @GetMapping
    public List<Item> list(@PathVariable Long shopId, Principal principal) {
        requireMember(shopId, principal);
        return db.query("SELECT * FROM inventory WHERE shop_id = ? ORDER BY lower(name)",
            (rs, row) -> new Item(rs.getLong("id"), rs.getString("name"), rs.getBigDecimal("price"),
                rs.getBigDecimal("cost"), rs.getBigDecimal("quantity"),
                rs.getBigDecimal("min_qty"), rs.getBigDecimal("max_qty")), shopId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody Item i, Principal principal) {
        requireMember(shopId, principal);
        if (i.id() == null) {
            db.update("INSERT INTO inventory (shop_id, name, price, cost, quantity, min_qty, max_qty) VALUES (?, ?, ?, ?, ?, ?, ?)",
                shopId, i.name().trim(), i.price(), i.cost(), i.quantity(), i.minQty(), i.maxQty());
        } else {
            db.update("UPDATE inventory SET name = ?, price = ?, cost = ?, quantity = ?, min_qty = ?, max_qty = ? WHERE id = ? AND shop_id = ?",
                i.name().trim(), i.price(), i.cost(), i.quantity(), i.minQty(), i.maxQty(), i.id(), shopId);
        }
    }

    @PostMapping("/{id}/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long shopId, @PathVariable Long id, Principal principal) {
        requireMember(shopId, principal);
        db.update("DELETE FROM inventory WHERE id = ? AND shop_id = ?", id, shopId);
    }

    private void requireMember(Long shopId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
