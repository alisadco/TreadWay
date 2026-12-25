package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.treadbay.backend.TestDatabase;
import com.treadbay.backend.service.TwilioClient;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Calls the real API against a real database. Every test gets its own user and shop. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestDatabase.class)
abstract class ApiTest {

    static final JsonMapper JSON = new JsonMapper();

    @Autowired MockMvc mvc;
    @MockitoBean TwilioClient twilio; // no test ever sends a real text

    String email;
    String shop; // such as /api/shops/1

    @BeforeEach
    void createUserAndShop() throws Exception {
        email = register();
        shop = "/api/shops/" + send(201, "/api/shops", Map.of("name", " Tires ", "phone", "313-555-0100")).get("id");
    }

    /** Creates an account and returns its email. */
    String register() throws Exception {
        String address = UUID.randomUUID() + "@example.com";
        send(201, "/api/auth/register", Map.of("email", address, "password", "password123", "fullName", "Sam"));
        return address;
    }

    /** Does something as another person, then switches back. */
    void as(String otherEmail, Action action) throws Exception {
        String me = email;
        email = otherEmail;
        try {
            action.run();
        } finally {
            email = me;
        }
    }

    interface Action {
        void run() throws Exception;
    }

    JsonNode read(int status, String path, Object... variables) throws Exception {
        return call(status, get(path, variables));
    }

    JsonNode send(int status, String path, Object body) throws Exception {
        return call(status, post(path).with(csrf()).contentType(MediaType.APPLICATION_JSON)
            .content(body instanceof String text ? text : JSON.writeValueAsString(body)));
    }

    JsonNode send(int status, String path) throws Exception {
        return call(status, post(path).with(csrf()));
    }

    private JsonNode call(int status, MockHttpServletRequestBuilder request) throws Exception {
        if (email != null) request.with(user(email));
        var response = mvc.perform(request).andReturn().getResponse();
        String body = response.getContentAsString(StandardCharsets.UTF_8);
        assertEquals(status, response.getStatus(), body);
        String type = response.getContentType();
        return type != null && type.contains("json") ? JSON.readTree(body) : null;
    }

    // ---- things most tests need

    long addCustomer(String firstName, String phone) throws Exception {
        return send(200, shop + "/customers", Map.of("firstName", firstName, "phone", phone)).get("id").asLong();
    }

    long addCar(long customerId, Map<String, ?> car) throws Exception {
        return send(200, shop + "/customers/" + customerId + "/cars", car).get("id").asLong();
    }

    long addTicket() throws Exception {
        return send(200, shop + "/tickets").get("id").asLong();
    }

    /** A ticket with one service at this price. */
    long addTicket(int price) throws Exception {
        long id = addTicket();
        send(200, shop + "/tickets/" + id, ticket(null, null, line("Rotate", price)));
        return id;
    }

    static Map<String, Object> ticket(Long customerId, Long vehicleId, Map<?, ?>... services) {
        var body = new HashMap<String, Object>();
        body.put("customerId", customerId);
        body.put("vehicleId", vehicleId);
        body.put("services", List.of(services));
        body.put("tags", List.of());
        return body;
    }

    static Map<String, Object> line(String name, int price) {
        return Map.of("name", name, "price", price);
    }

    static Map<String, Object> civic(String vin) {
        return Map.of("year", 2019, "make", " Honda ", "model", "Civic", "color", "Red", "vin", vin,
            "plate", "abc-123", "plateState", "MI");
    }

    void pay(int status, long ticketId, int amount) throws Exception {
        send(status, shop + "/tickets/" + ticketId + "/payments", Map.of("method", "CASH", "amount", amount));
    }

    void saveBoard(int status, List<String> columns, Map<Long, String> placements) throws Exception {
        send(status, shop + "/board", Map.of(
            "columns", columns.stream().map(id -> Map.of("id", id, "name", "Column " + id)).toList(),
            "placements", placements.entrySet().stream()
                .map(p -> Map.of("ticketId", p.getKey(), "columnId", p.getValue())).toList()));
    }
}
