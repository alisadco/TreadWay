package com.treadbay.backend.controller;

import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops/{shopId}/customers/{customerId}")
public class MessageController {

    public record Text(@NotBlank @Size(max = 1600) String body) {}
    public record Consent(boolean agreed) {}
    public record Message(Long id, boolean inbound, String body, String date) {}

    // set these as environment variables; never put them in the code
    @Value("${TWILIO_ACCOUNT_SID:}") private String sid;
    @Value("${TWILIO_AUTH_TOKEN:}") private String token;
    @Value("${TWILIO_FROM_NUMBER:}") private String from;

    private final JdbcTemplate db;
    private final UserRepository users;
    private final RestClient http = RestClient.create("https://api.twilio.com/2010-04-01/Accounts");

    public MessageController(JdbcTemplate db, UserRepository users) {
        this.db = db;
        this.users = users;
    }

    @GetMapping("/messages")
    public Map<String, Object> list(@PathVariable Long shopId, @PathVariable Long customerId, Principal principal) {
        Map<String, Object> customer = customer(shopId, customerId, principal);
        String phone = e164((String) customer.get("phone"));
        String warning = "";
        if (configured() && phone != null) {
            try {
                fetchReplies(shopId, phone);
            } catch (RestClientException e) {
                warning = "Could not check Twilio for replies.";
            }
        }
        List<Message> messages = db.query("SELECT * FROM messages WHERE shop_id = ? AND phone = ? ORDER BY created_at, id",
            (rs, row) -> new Message(rs.getLong("id"), rs.getBoolean("inbound"), rs.getString("body"),
                rs.getObject("created_at", OffsetDateTime.class).toString()), shopId, phone);
        return Map.of("messages", messages, "consent", customer.get("sms_consent"),
            "configured", configured(), "warning", warning);
    }

    @PostMapping("/consent")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void consent(@PathVariable Long shopId, @PathVariable Long customerId,
            @RequestBody Consent consent, Principal principal) {
        customer(shopId, customerId, principal);
        db.update("UPDATE customers SET sms_consent = ? WHERE id = ?", consent.agreed(), customerId);
    }

    // problems come back as {"error": ...} so the chat can show them
    @PostMapping("/messages")
    public Map<String, String> send(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody Text text, Principal principal) {
        Map<String, Object> customer = customer(shopId, customerId, principal);
        String phone = e164((String) customer.get("phone"));
        if (!configured()) return Map.of("error", "Twilio is not set up on the server.");
        if (phone == null) return Map.of("error", "This customer needs a 10-digit US or Canadian phone number.");
        if (!(Boolean) customer.get("sms_consent")) return Map.of("error", "The customer has not agreed to texts.");
        var form = new LinkedMultiValueMap<String, String>();
        form.add("From", from);
        form.add("To", phone);
        form.add("Body", text.body().trim());
        try {
            Map<?, ?> sent = http.post().uri("/{sid}/Messages.json", sid)
                .headers(h -> h.setBasicAuth(sid, token))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form).retrieve().body(Map.class);
            db.update("INSERT INTO messages (shop_id, phone, inbound, body, sid) VALUES (?, ?, false, ?, ?)",
                shopId, phone, text.body().trim(), sent.get("sid"));
            return Map.of("error", "");
        } catch (RestClientException e) {
            return Map.of("error", "Twilio did not accept the message. Check the Twilio console; "
                + "the customer may have replied STOP.");
        }
    }

    // only replies that arrived after this shop first texted the number
    private void fetchReplies(Long shopId, String phone) {
        OffsetDateTime first = db.queryForObject(
            "SELECT min(created_at) FROM messages WHERE shop_id = ? AND phone = ? AND NOT inbound",
            OffsetDateTime.class, shopId, phone);
        if (first == null) return;
        Map<?, ?> page = http.get().uri("/{sid}/Messages.json?From={from}&To={to}&PageSize=50", sid, phone, from)
            .headers(h -> h.setBasicAuth(sid, token)).retrieve().body(Map.class);
        for (Object item : (List<?>) page.get("messages")) {
            Map<?, ?> m = (Map<?, ?>) item;
            OffsetDateTime at = OffsetDateTime.parse((String) m.get("date_created"), DateTimeFormatter.RFC_1123_DATE_TIME);
            if (at.isBefore(first)) continue;
            db.update("INSERT INTO messages (shop_id, phone, inbound, body, sid, created_at) "
                + "VALUES (?, ?, true, left(?, 1600), ?, ?) ON CONFLICT (sid) DO NOTHING",
                shopId, phone, m.get("body"), m.get("sid"), at);
        }
    }

    private boolean configured() {
        return !sid.isBlank() && !token.isBlank() && !from.isBlank();
    }

    private String e164(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        if (digits.length() == 10) return "+1" + digits;
        return digits.length() == 11 && digits.startsWith("1") ? "+" + digits : null;
    }

    private Map<String, Object> customer(Long shopId, Long customerId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return db.queryForList("SELECT phone, sms_consent FROM customers WHERE id = ? AND shop_id = ?",
            customerId, shopId).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
