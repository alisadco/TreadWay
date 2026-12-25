package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ShopSettingsIT extends ApiTest {

    private static Map<String, Object> item(Long id, String name, int quantity) {
        var item = new HashMap<String, Object>(
            Map.of("name", name, "price", 100, "cost", 50, "quantity", quantity, "minQty", 2, "maxQty", 8));
        if (id != null) item.put("id", id);
        return item;
    }

    private int stock() throws Exception {
        return read(200, shop + "/inventory").get(0).get("quantity").asInt();
    }

    @Test
    void managesInventory() throws Exception {
        send(204, shop + "/inventory", item(null, " tire ", 4));
        send(204, shop + "/inventory", item(null, "Bolt", 9));
        var items = read(200, shop + "/inventory");
        assertEquals("Bolt", items.get(0).get("name").stringValue());
        long tire = items.get(1).get("id").asLong();
        send(204, shop + "/inventory", item(tire, "A tire", 5));
        send(204, shop + "/inventory", item(999999L, "Ghost", 5)); // nothing to change
        assertEquals("A tire", read(200, shop + "/inventory").get(0).get("name").stringValue());

        // people from other shops can't delete it
        as(register(), () -> send(404, shop + "/inventory/" + tire + "/delete"));
        send(204, shop + "/inventory/" + tire + "/delete");
        assertEquals(1, read(200, shop + "/inventory").size());
    }

    @Test
    void partsLeaveStockWhileTheyAreOnATicket() throws Exception {
        send(204, shop + "/inventory", item(null, "Tire", 10));
        long tire = read(200, shop + "/inventory").get(0).get("id").asLong();
        long ticket = addTicket();
        String items = "[{\"kind\":\"part\",\"name\":\"Tire\",\"qty\":4,\"price\":100,\"inventoryId\":" + tire + "}]";
        send(200, shop + "/tickets/" + ticket, ticket(null, null, Map.of("name", "Tires", "price", 400, "items", items)));
        assertEquals(6, stock());
        send(200, shop + "/tickets/" + ticket + "/delete");
        assertEquals(10, stock());
    }

    @Test
    void replacesTheServiceList() throws Exception {
        for (var names : List.of(List.of(" Rotate ", "Balance"), List.of("Balance"))) {
            send(204, shop + "/services", Map.of("services",
                names.stream().map(name -> Map.of("name", name, "items", "[]")).toList()));
            var saved = read(200, shop + "/services");
            assertEquals(names.size(), saved.size());
            assertEquals(names.getFirst().trim(), saved.get(0).get("name").stringValue());
        }
    }

    @Test
    void savesTheProfile() throws Exception {
        assertEquals("", read(200, shop + "/profile").get("address").stringValue());
        send(204, shop + "/profile", Map.of("phone", "3135550100", "address", "1 Main", "taxRate", 6.125, "taxLabor", true));
        send(204, shop + "/profile", Map.of("address", "2 Main")); // tax settings are kept
        var profile = read(200, shop + "/profile");
        assertEquals("2 Main", profile.get("address").stringValue());
        assertEquals(6.125, profile.get("taxRate").asDouble());
        assertTrue(profile.get("taxLabor").asBoolean());
    }
}
