package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class TicketsIT extends ApiTest {

    private String path(long ticketId) {
        return shop + "/tickets/" + ticketId;
    }

    private JsonNode onlyTicket() throws Exception {
        return read(200, shop + "/tickets").get(0);
    }

    @Test
    void savesATicket() throws Exception {
        long ann = addCustomer("Ann", "3135550101");
        long car = addCar(ann, civic(""));
        long id = addTicket();
        assertEquals("", onlyTicket().get("car").stringValue());

        var body = new HashMap<>(ticket(ann, car,
            Map.of("name", " Tires ", "price", 100, "items", "[]", "extra", "{\"kind\":\"discount\"}"), line("Rotate", 20)));
        body.put("odoIn", 10);
        body.put("odoOut", 12);
        body.put("tags", List.of(Map.of("name", " Rush ", "color", "#1d4ed8")));
        send(200, path(id), body);

        var saved = onlyTicket();
        assertEquals("Red 2019 Honda Civic", saved.get("car").stringValue());
        assertEquals("MI ABC123", saved.get("plate").stringValue());
        assertEquals("Ann", saved.get("customerName").stringValue());
        assertEquals(120, saved.get("price").asInt());
        assertEquals("Rush", saved.get("tags").get(0).get("name").stringValue());
        var services = read(200, path(id) + "/services");
        assertEquals("Tires", services.get(0).get("name").stringValue());
        assertEquals("{}", services.get(1).get("extra").stringValue());
        assertEquals(0, read(200, path(999999) + "/services").size());
    }

    @Test
    void theOdometerCanNotGoBackwards() throws Exception {
        var body = new HashMap<>(ticket(null, null));
        body.put("odoIn", 10);
        body.put("odoOut", 5);
        assertEquals("Odometer out can’t be lower than odometer in.",
            send(400, path(addTicket()), body).get("message").stringValue());
    }

    @Test
    void filtersTickets() throws Exception {
        long ann = addCustomer("Ann", "3135550101");
        long car = addCar(ann, Map.of("year", 2001, "make", "Kia", "model", "Rio"));
        send(200, path(addTicket()), ticket(ann, car));
        addTicket();
        assertEquals(2, read(200, shop + "/tickets").size());
        assertEquals(1, read(200, shop + "/tickets?customerId=" + ann).size());
        assertEquals(1, read(200, shop + "/tickets?vehicleId=" + car).size());
        assertTrue(read(200, shop + "/tickets?vehicleId=" + car).get(0).get("plate").isNull());
    }

    @Test
    void theCarMustBelongToTheCustomer() throws Exception {
        long ann = addCustomer("Ann", "3135550101");
        long bob = addCustomer("Bob", "3135550102");
        long car = addCar(ann, civic(""));
        long other = addCar(ann, Map.of("year", 2001, "make", "Kia", "model", "Rio"));
        long id = addTicket();
        send(400, path(id), ticket(bob, car));
        send(400, path(id), ticket(null, car));
        send(400, path(id), ticket(999999L, null));
        send(400, path(id), ticket(ann, 999999L));
        send(400, path(999999), ticket(null, null));

        // a sold car stays on the tickets it was already on, but nowhere else
        send(200, path(id), ticket(ann, car));
        send(200, shop + "/customers/" + ann + "/cars/" + car + "/remove");
        send(200, path(id), ticket(ann, car));
        send(400, path(id), ticket(bob, car));
        send(200, path(id), ticket(ann, null));
        send(400, path(id), ticket(ann, car));
        send(200, path(id), ticket(ann, other));
        send(400, path(id), ticket(ann, car));
    }

    @Test
    void savesTagsAlone() throws Exception {
        long id = addTicket();
        var tags = Map.of("tags", List.of(Map.of("name", "Rush", "color", "#1d4ed8")));
        send(200, path(id) + "/tags", tags);
        send(200, path(id) + "/tags", tags);
        assertEquals(1, onlyTicket().get("tags").size());
        send(404, path(999999) + "/tags", tags);
    }

    @Test
    void takesPaymentsUpToTheBalance() throws Exception {
        long id = addTicket(100);
        pay(200, id, 60);
        pay(400, id, 41);
        pay(200, id, 40);
        pay(400, 999999, 1);
        assertEquals(100, onlyTicket().get("paid").asInt());
        var payments = read(200, path(id) + "/payments");
        assertEquals("CASH", payments.get(0).get("method").stringValue());
        assertEquals(0, read(200, path(999999) + "/payments").size());

        String refusal = send(409, path(id) + "/delete").get("message").stringValue();
        assertEquals("This ticket has payments. Remove them first, then delete it.", refusal);
        for (JsonNode payment : payments) send(200, path(id) + "/payments/" + payment.get("id") + "/delete");
        send(200, path(id) + "/delete");
        send(200, path(id) + "/delete"); // already gone
        assertEquals(0, read(200, shop + "/tickets").size());
    }

    @Test
    void onlyPaidTicketsCanBeInvoiced() throws Exception {
        long id = addTicket(100);
        long free = addTicket();
        saveBoard(409, List.of("invoice"), Map.of(id, "invoice"));
        saveBoard(409, List.of("invoice"), Map.of(free, "invoice")); // nothing to pay is not the same as paid
        pay(200, id, 100);
        saveBoard(204, List.of("invoice"), Map.of(id, "invoice"));
        saveBoard(204, List.of("invoice"), Map.of(id, "invoice", 999999L, "invoice"));

        // an invoiced ticket can't grow or lose its payments
        send(409, path(id), ticket(null, null, line("Rotate", 101)));
        send(200, path(id), ticket(null, null, line("Rotate", 90)));
        send(200, path(id), ticket(null, null, line("Rotate", 100))); // still covered by what was paid
        long payment = read(200, path(id) + "/payments").get(0).get("id").asLong();
        String refusal = send(409, path(id) + "/payments/" + payment + "/delete").get("message").stringValue();
        assertEquals("This ticket is in Invoice. Move it to another column first, then remove the payment.", refusal);
        refusal = send(409, path(id) + "/delete").get("message").stringValue();
        assertEquals("This ticket has payments. Move it out of Invoice and remove them, then delete it.", refusal);
    }

    @Test
    void columnsWithTicketsCanNotBeDeleted() throws Exception {
        long id = addTicket();
        saveBoard(204, List.of("a", "b"), Map.of(id, "a"));
        saveBoard(409, List.of("b"), Map.of(id, "b"));
        saveBoard(204, List.of("b", "a"), Map.of(id, "b"));
        saveBoard(204, List.of("b"), Map.of());
        saveBoard(204, List.of("b"), Map.of(999999L, "b"));
        saveBoard(204, List.of("c"), Map.of()); // the ticket in it no longer exists
        saveBoard(204, List.of("c"), Map.of(id, "c"));
        var board = read(200, shop + "/board");
        assertEquals("Column c", board.get("columns").get(0).get("name").stringValue());
        assertEquals(id, board.get("placements").get(0).get("ticketId").asLong());
    }
}
