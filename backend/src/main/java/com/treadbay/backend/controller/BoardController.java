package com.treadbay.backend.controller;

import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}/board")
public class BoardController {

    public record Column(@NotBlank @Size(max = 36) String id, @NotBlank @Size(max = 30) String name) {}
    public record Placement(@NotNull Long ticketId, @NotBlank @Size(max = 36) String columnId) {}
    public record Board(@NotNull List<@Valid Column> columns, @NotNull List<@Valid Placement> placements) {}

    private final JdbcTemplate db;
    private final UserRepository users;

    public BoardController(JdbcTemplate db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Board load(@PathVariable Long shopId, Principal principal) {
        requireMember(shopId, principal);
        List<Column> columns = db.query(
            "SELECT id, name FROM board_columns WHERE shop_id = ? ORDER BY position",
            (rs, row) -> new Column(rs.getString("id"), rs.getString("name")), shopId);
        List<Placement> placements = db.query(
            "SELECT ticket_id, column_id FROM board_placements WHERE shop_id = ? ORDER BY position",
            (rs, row) -> new Placement(rs.getLong("ticket_id"), rs.getString("column_id")), shopId);
        return new Board(columns, placements);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void save(@PathVariable Long shopId, @Valid @RequestBody Board board, Principal principal) {
        requireMember(shopId, principal);
        // a column that still holds tickets can never be deleted
        List<String> kept = board.columns().stream().map(Column::id).toList();
        List<String> occupied = db.queryForList(
            "SELECT DISTINCT p.column_id FROM board_placements p "
                + "JOIN tickets t ON t.id = p.ticket_id AND t.shop_id = p.shop_id "
                + "JOIN board_columns c ON c.id = p.column_id AND c.shop_id = p.shop_id WHERE p.shop_id = ?",
            String.class, shopId);
        if (!kept.containsAll(occupied)) throw new ResponseStatusException(HttpStatus.CONFLICT);
        // only fully paid tickets can be moved into Invoice
        List<Long> invoiced = db.queryForList(
            "SELECT ticket_id FROM board_placements WHERE shop_id = ? AND column_id = 'invoice'",
            Long.class, shopId);
        for (Placement p : board.placements()) {
            if (!p.columnId().equals("invoice") || invoiced.contains(p.ticketId())) continue;
            Integer unpaid = db.queryForObject("SELECT count(*) FROM tickets t WHERE t.id = ? AND t.shop_id = ? "
                + "AND (t.total <= 0 OR t.total > (SELECT coalesce(sum(amount), 0) FROM ticket_payments "
                + "WHERE ticket_id = t.id))", Integer.class, p.ticketId(), shopId);
            if (unpaid > 0) throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        db.update("DELETE FROM board_columns WHERE shop_id = ?", shopId);
        db.update("DELETE FROM board_placements WHERE shop_id = ?", shopId);
        int position = 0;
        for (Column c : board.columns()) {
            db.update("INSERT INTO board_columns (shop_id, id, name, position) VALUES (?, ?, ?, ?)",
                shopId, c.id(), c.name(), position++);
        }
        int order = 0;
        for (Placement p : board.placements()) {
            db.update("INSERT INTO board_placements (shop_id, ticket_id, column_id, position) "
                + "VALUES (?, ?, ?, ?)", shopId, p.ticketId(), p.columnId(), order++);
        }
    }

    private void requireMember(Long shopId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
