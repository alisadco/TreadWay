package com.treadbay.backend.controller;

import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.security.Principal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}")
@Transactional
public class TicketController {

    public record Tag(@NotBlank @Size(max = 30) String name,
        @NotNull @Pattern(regexp = "#[0-9a-fA-F]{6}") String color) {}
    public record Car(Long id, @NotNull @Min(1900) @Max(2100) Integer year,
        @NotBlank @Size(max = 60) String make, @NotBlank @Size(max = 60) String model,
        @Size(max = 100) String trim, @Size(max = 20) String color,
        @Size(max = 10) String plate, @Size(max = 2) String plateState,
        @Size(max = 17) String vin) {}
    public record Customer(Long id, String name, String phone, String firstName, String lastName, String email,
        String address, String city, String state, String zip, List<Car> cars) {}
    public record Line(@NotBlank @Size(max = 200) String name,
        @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal price,
        @Size(max = 20000) String items, @Size(max = 1000) String extra) {}
    public record TagList(@NotNull @Size(max = 10) List<@NotNull @Valid Tag> tags) {}
    public record CarMatch(Car car, List<Customer> owners) {}
    public record Ticket(Long id, Long customerId, Long vehicleId, String car, String customerName,
        String phone, String service, BigDecimal price, String plate, Integer odoIn, Integer odoOut, String date,
        List<Tag> tags, BigDecimal paid) {}
    public record NewPayment(@NotNull @Pattern(regexp = "CARD|CASH") String method,
        @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal amount) {}
    public record Payment(Long id, String method, BigDecimal amount, String date) {}
    public record NewCustomer(@NotBlank @Size(max = 59) String firstName, @Size(max = 60) String lastName,
        @NotBlank @Size(max = 30) String phone, @Size(max = 255) String email, @Size(max = 200) String address,
        @Size(max = 80) String city, @Size(max = 2) String state, @Size(max = 10) String zip) {
        String name() { return (firstName.trim() + " " + (lastName == null ? "" : lastName.trim())).trim(); }
    }
    public record TicketUpdate(Long customerId, Long vehicleId, @NotNull @Size(max = 30) List<@Valid Line> services,
        @Min(0) Integer odoIn, @Min(0) Integer odoOut,
        @NotNull @Size(max = 10) List<@Valid Tag> tags) {}

    private final JdbcTemplate db;
    private final UserRepository users;

    public TicketController(JdbcTemplate db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    // matches a name, email or phone number
    @GetMapping("/customers")
    public List<Customer> search(@PathVariable Long shopId, @RequestParam String q, Principal principal) {
        requireMember(shopId, principal);
        String text = q.trim();
        if (text.length() < 2) return List.of();
        String digits = text.matches("[0-9()+ .-]+") ? text.replaceAll("\\D", "") : "";
        return customers("shop_id = ? AND (name ILIKE ? OR email ILIKE ? "
                + "OR (? <> '' AND regexp_replace(phone, '[^0-9]', '', 'g') LIKE ?))",
            shopId, like(text), like(text), digits, "%" + digits + "%").stream().limit(10).toList();
    }

    private String like(String text) {
        return "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    @GetMapping("/customers/{customerId}")
    public Customer customer(@PathVariable Long shopId, @PathVariable Long customerId, Principal principal) {
        requireMember(shopId, principal);
        return customers("shop_id = ? AND id = ?", shopId, customerId).stream().findFirst()
            .orElseThrow(this::badRequest);
    }

    @PostMapping("/customers")
    public Customer addCustomer(@PathVariable Long shopId, @Valid @RequestBody NewCustomer c, Principal principal) {
        requireMember(shopId, principal);
        Long id = db.queryForObject("INSERT INTO customers (shop_id, name, phone) VALUES (?, ?, ?) RETURNING id",
            Long.class, shopId, c.name(), c.phone());
        writeCustomer(shopId, id, c);
        return customer(shopId, id, principal);
    }

    private void writeCustomer(Long shopId, Long id, NewCustomer c) {
        db.update("UPDATE customers SET name = ?, phone = ?, first_name = ?, last_name = ?, email = ?, "
            + "address = ?, city = ?, state = ?, zip = ? WHERE id = ? AND shop_id = ?",
            c.name(), c.phone(), c.firstName().trim(), c.lastName(), c.email(), c.address(), c.city(),
            c.state(), c.zip(), id, shopId);
    }

    @PostMapping("/customers/{customerId}/cars")
    public Car addCar(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody Car car, Principal principal) {
        customer(shopId, customerId, principal);
        String plate = cleanPlate(car.plate());
        Long id = db.queryForObject(
            "INSERT INTO vehicles (shop_id, model_year, make, model, trim_level, color, plate, plate_state, vin) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
            Long.class, shopId, car.year(), car.make().trim(), car.model().trim(), car.trim(), car.color(),
            plate.isEmpty() ? null : plate, plate.isEmpty() ? null : car.plateState(), cleanVin(car.vin()));
        db.update("INSERT INTO customer_vehicles (customer_id, vehicle_id) VALUES (?, ?)", customerId, id);
        return new Car(id, car.year(), car.make(), car.model(), car.trim(), car.color(), plate, car.plateState(), cleanVin(car.vin()));
    }

    // adds an existing car to another owner
    @PostMapping("/customers/{customerId}/cars/{carId}")
    public void addOwner(@PathVariable Long shopId, @PathVariable Long customerId,
            @PathVariable Long carId, Principal principal) {
        customer(shopId, customerId, principal);
        if (count("SELECT count(*) FROM vehicles WHERE id = ? AND shop_id = ?", carId, shopId) == 0) {
            throw badRequest();
        }
        db.update("INSERT INTO customer_vehicles (customer_id, vehicle_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
            customerId, carId);
    }

    // matches a plate, VIN, or words such as "2019 Honda"
    @GetMapping("/cars")
    public List<CarMatch> findCars(@PathVariable Long shopId, @RequestParam String q, Principal principal) {
        requireMember(shopId, principal);
        String code = cleanPlate(q);
        if (q.trim().length() < 2) return List.of();
        String codeLike = code.isEmpty() ? "" : "%" + code + "%";
        return db.query("SELECT * FROM vehicles WHERE shop_id = ? AND (plate LIKE ? OR vin LIKE ? "
                + "OR concat_ws(' ', color, model_year, make, model, trim_level) ILIKE ?) ORDER BY id DESC LIMIT 10",
            (rs, row) -> new CarMatch(car(rs), customers(
                "id IN (SELECT customer_id FROM customer_vehicles WHERE vehicle_id = ?)", rs.getLong("id"))),
            shopId, codeLike, codeLike, like(q.trim()));
    }

    @GetMapping("/tickets")
    public List<Ticket> list(@PathVariable Long shopId, @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long vehicleId, Principal principal) {
        requireMember(shopId, principal);
        Map<Long, List<Tag>> tags = new HashMap<>();
        db.query("SELECT g.* FROM ticket_tags g JOIN tickets t ON t.id = g.ticket_id "
                + "WHERE t.shop_id = ? ORDER BY g.ticket_id, g.position",
            (RowCallbackHandler) rs -> tags.computeIfAbsent(rs.getLong("ticket_id"), id -> new ArrayList<>())
                .add(new Tag(rs.getString("name"), rs.getString("color"))),
            shopId);
        return db.query(
            "SELECT (SELECT coalesce(sum(amount), 0) FROM ticket_payments p WHERE p.ticket_id = t.id) AS paid, t.*, concat_ws(' ', v.color, v.model_year, v.make, v.model, v.trim_level) AS car, "
                + "c.name, c.phone, nullif(concat_ws(' ', v.plate_state, v.plate), '') AS plate FROM tickets t "
                + "LEFT JOIN customers c ON c.id = t.customer_id LEFT JOIN vehicles v ON v.id = t.vehicle_id "
                + "WHERE t.shop_id = ? AND (?::bigint IS NULL OR t.customer_id = ?) "
                + "AND (?::bigint IS NULL OR t.vehicle_id = ?) ORDER BY t.id",
            (rs, row) -> new Ticket(rs.getLong("id"), (Long) rs.getObject("customer_id"),
                (Long) rs.getObject("vehicle_id"), rs.getString("car"), rs.getString("name"),
                rs.getString("phone"), rs.getString("description"), rs.getBigDecimal("total"),
                rs.getString("plate"), (Integer) rs.getObject("odo_in"), (Integer) rs.getObject("odo_out"),
                rs.getString("created_at").substring(0, 10), tags.getOrDefault(rs.getLong("id"), List.of()), rs.getBigDecimal("paid")),
            shopId, customerId, customerId, vehicleId, vehicleId);
    }

    @PostMapping("/tickets")
    public Map<String, Long> create(@PathVariable Long shopId, Principal principal) {
        requireMember(shopId, principal);
        return Map.of("id", db.queryForObject(
            "INSERT INTO tickets (shop_id) VALUES (?) RETURNING id", Long.class, shopId));
    }

    @PostMapping("/tickets/{ticketId}")
    public void update(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody TicketUpdate t, Principal principal) {
        requireMember(shopId, principal);
        if (t.customerId() != null) customer(shopId, t.customerId(), principal);
        if (t.vehicleId() != null && count(
                "SELECT count(*) FROM customer_vehicles WHERE customer_id = ? AND vehicle_id = ?",
                t.customerId(), t.vehicleId()) == 0
                && count("SELECT count(*) FROM tickets WHERE id = ? AND shop_id = ? AND customer_id = ? "
                    + "AND vehicle_id = ?", ticketId, shopId, t.customerId(), t.vehicleId()) == 0) {
            throw badRequest();
        }
        String names = String.join(", ", t.services().stream().map(Line::name).toList());
        BigDecimal total = t.services().stream().map(Line::price).reduce(BigDecimal.ZERO, BigDecimal::add);
        // an invoiced ticket can't grow past what has been paid
        if (count("SELECT count(*) FROM board_placements b JOIN tickets k ON k.id = b.ticket_id "
                + "WHERE b.ticket_id = ? AND b.shop_id = ? AND b.column_id = 'invoice' AND ? > k.total "
                + "AND ? > (SELECT coalesce(sum(amount), 0) FROM ticket_payments WHERE ticket_id = k.id)",
                ticketId, shopId, total, total) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        int changed = db.update("UPDATE tickets SET customer_id = ?, vehicle_id = ?, description = ?, total = ?, "
            + "odo_in = ?, odo_out = ? WHERE id = ? AND shop_id = ?",
            t.customerId(), t.vehicleId(), names.substring(0, Math.min(names.length(), 1000)), total,
            t.odoIn(), t.odoOut(), ticketId, shopId);
        if (changed == 0) throw badRequest();
        db.update("DELETE FROM ticket_tags WHERE ticket_id = ?", ticketId);
        int tagPosition = 0;
        for (Tag tag : t.tags()) {
            db.update("INSERT INTO ticket_tags (ticket_id, position, name, color) VALUES (?, ?, ?, ?)",
                ticketId, tagPosition++, tag.name().trim(), tag.color());
        }
        db.update("DELETE FROM ticket_services WHERE ticket_id = ?", ticketId);
        int position = 0;
        for (Line line : t.services()) {
            db.update("INSERT INTO ticket_services (ticket_id, position, name, price, items, extra) VALUES (?, ?, ?, ?, coalesce(?::jsonb, '[]'), coalesce(?::jsonb, '{}'))",
                ticketId, position++, line.name().trim(), line.price(), line.items(), line.extra());
        }
    }

    @PostMapping("/tickets/{ticketId}/tags")
    public void saveTags(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody TagList body, Principal principal) {
        requireMember(shopId, principal);
        if (count("SELECT count(*) FROM tickets WHERE id = ? AND shop_id = ?", ticketId, shopId) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        db.update("DELETE FROM ticket_tags WHERE ticket_id = ?", ticketId);
        int position = 0;
        for (Tag tag : body.tags()) {
            db.update("INSERT INTO ticket_tags (ticket_id, position, name, color) VALUES (?, ?, ?, ?)",
                ticketId, position++, tag.name().trim(), tag.color());
        }
    }

    @GetMapping("/tickets/{ticketId}/services")
    public List<Line> services(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        requireMember(shopId, principal);
        return db.query("SELECT s.name, s.price, s.items, s.extra FROM ticket_services s JOIN tickets t ON t.id = s.ticket_id "
            + "WHERE t.id = ? AND t.shop_id = ? ORDER BY s.position",
            (rs, row) -> new Line(rs.getString("name"), rs.getBigDecimal("price"), rs.getString("items"), rs.getString("extra")), ticketId, shopId);
    }

    @PostMapping("/tickets/{ticketId}/delete")
    public void delete(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        requireMember(shopId, principal);
        // money records must be removed on purpose before a ticket can be deleted
        if (count("SELECT count(*) FROM ticket_payments WHERE ticket_id = ?", ticketId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        db.update("DELETE FROM tickets WHERE id = ? AND shop_id = ?", ticketId, shopId);
        db.update("DELETE FROM board_placements WHERE ticket_id = ? AND shop_id = ?", ticketId, shopId);
    }

    @PostMapping("/customers/{customerId}")
    public void editCustomer(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody NewCustomer c, Principal principal) {
        requireMember(shopId, principal);
        writeCustomer(shopId, customerId, c);
    }

    // unlinks the car from this owner; the car and its history are kept
    @PostMapping("/customers/{customerId}/cars/{carId}/remove")
    public void removeCar(@PathVariable Long shopId, @PathVariable Long customerId,
            @PathVariable Long carId, Principal principal) {
        customer(shopId, customerId, principal);
        db.update("DELETE FROM customer_vehicles WHERE customer_id = ? AND vehicle_id = ?", customerId, carId);
    }

    @PostMapping("/cars/{carId}")
    public void editCar(@PathVariable Long shopId, @PathVariable Long carId,
            @Valid @RequestBody Car car, Principal principal) {
        requireMember(shopId, principal);
        String plate = cleanPlate(car.plate());
        db.update("UPDATE vehicles SET model_year = ?, make = ?, model = ?, trim_level = ?, color = ?, "
            + "plate = ?, plate_state = ?, vin = ? WHERE id = ? AND shop_id = ?",
            car.year(), car.make().trim(), car.model().trim(), car.trim(), car.color(),
            plate.isEmpty() ? null : plate, plate.isEmpty() ? null : car.plateState(), cleanVin(car.vin()), carId, shopId);
    }

    @GetMapping("/tickets/{ticketId}/payments")
    public List<Payment> payments(@PathVariable Long shopId, @PathVariable Long ticketId, Principal principal) {
        requireMember(shopId, principal);
        return db.query("SELECT p.* FROM ticket_payments p JOIN tickets t ON t.id = p.ticket_id "
            + "WHERE t.id = ? AND t.shop_id = ? ORDER BY p.id",
            (rs, row) -> new Payment(rs.getLong("id"), rs.getString("method"), rs.getBigDecimal("amount"),
                rs.getString("created_at").substring(0, 10)), ticketId, shopId);
    }

    @PostMapping("/tickets/{ticketId}/payments")
    public void pay(@PathVariable Long shopId, @PathVariable Long ticketId,
            @Valid @RequestBody NewPayment payment, Principal principal) {
        requireMember(shopId, principal);
        // locking the ticket stops two people from paying the same balance
        BigDecimal total = db.queryForList("SELECT total FROM tickets WHERE id = ? AND shop_id = ? FOR UPDATE",
            BigDecimal.class, ticketId, shopId).stream().findFirst().orElseThrow(this::badRequest);
        BigDecimal paid = db.queryForObject(
            "SELECT coalesce(sum(amount), 0) FROM ticket_payments WHERE ticket_id = ?", BigDecimal.class, ticketId);
        if (payment.amount().compareTo(total.subtract(paid)) > 0) throw badRequest();
        db.update("INSERT INTO ticket_payments (ticket_id, method, amount) VALUES (?, ?, ?)",
            ticketId, payment.method(), payment.amount());
    }

    @PostMapping("/tickets/{ticketId}/payments/{paymentId}/delete")
    public void removePayment(@PathVariable Long shopId, @PathVariable Long ticketId,
            @PathVariable Long paymentId, Principal principal) {
        requireMember(shopId, principal);
        if (count("SELECT count(*) FROM board_placements WHERE ticket_id = ? AND shop_id = ? "
                + "AND column_id = 'invoice'", ticketId, shopId) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        db.update("DELETE FROM ticket_payments WHERE id = ? AND ticket_id IN "
            + "(SELECT id FROM tickets WHERE id = ? AND shop_id = ?)", paymentId, ticketId, shopId);
    }

    private List<Customer> customers(String where, Object... args) {
        return db.query("SELECT * FROM customers WHERE " + where + " ORDER BY name",
            (rs, row) -> new Customer(rs.getLong("id"), rs.getString("name"), rs.getString("phone"),
                rs.getString("first_name"), rs.getString("last_name"), rs.getString("email"), rs.getString("address"),
                rs.getString("city"), rs.getString("state"), rs.getString("zip"),
                db.query("SELECT v.* FROM vehicles v JOIN customer_vehicles cv ON cv.vehicle_id = v.id "
                    + "WHERE cv.customer_id = ? ORDER BY v.id", (r, n) -> car(r), rs.getLong("id"))),
            args);
    }

    private Car car(ResultSet rs) throws SQLException {
        return new Car(rs.getLong("id"), (Integer) rs.getObject("model_year"), rs.getString("make"),
            rs.getString("model"), rs.getString("trim_level"), rs.getString("color"),
            rs.getString("plate"), rs.getString("plate_state"), rs.getString("vin"));
    }

    private String cleanVin(String vin) {
        String clean = cleanPlate(vin);
        return clean.isEmpty() ? null : clean;
    }

    private String cleanPlate(String plate) {
        return plate == null ? "" : plate.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    }

    private int count(String sql, Object... args) {
        return db.queryForObject(sql, Integer.class, args);
    }

    private ResponseStatusException badRequest() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    private void requireMember(Long shopId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
