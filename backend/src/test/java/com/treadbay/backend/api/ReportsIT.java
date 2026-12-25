package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;

class ReportsIT extends ApiTest {

    @Autowired JdbcTemplate db;

    private JsonNode report(String query) throws Exception {
        return read(200, shop + "/reports/revenue?zone=America/Detroit&" + query);
    }

    private static JsonNode row(JsonNode rows, String start) {
        for (JsonNode row : rows) if (row.get("start").stringValue().equals(start)) return row;
        return fail("no row for " + start + " in " + rows);
    }

    private static void check(JsonNode row, int payments, double revenue, double tax, double cost, double profit) {
        assertEquals(payments, row.get("payments").asInt(), row.toString());
        assertEquals(revenue, row.get("revenue").asDouble(), row.toString());
        assertEquals(tax, row.get("tax").asDouble(), row.toString());
        assertEquals(cost, row.get("cost").asDouble(), row.toString());
        assertEquals(profit, row.get("profit").asDouble(), row.toString());
    }

    /** Pays now, then moves the payment to another time. */
    private void payAt(String time, long ticket, int amount) throws Exception {
        pay(200, ticket, amount);
        db.update("update ticket_payments set created_at = ?::timestamptz where id = "
            + "(select max(id) from ticket_payments where ticket_id = ?)", time, ticket);
    }

    private void saveItem(Long id, int cost) throws Exception {
        var item = new HashMap<String, Object>(
            Map.of("name", "Tire", "price", 100, "cost", cost, "quantity", 10, "minQty", 0, "maxQty", 0));
        if (id != null) item.put("id", id);
        send(204, shop + "/inventory", item);
    }

    private long addTire(int cost) throws Exception {
        saveItem(null, cost);
        return read(200, shop + "/inventory").get(0).get("id").asLong();
    }

    private Map<String, Object> tires(long item, int quantity, Number price, String extra) {
        return Map.of("name", "Tires", "price", price, "extra", extra, "items",
            "[{\"kind\":\"part\",\"name\":\"Tire\",\"qty\":" + quantity + ",\"price\":100,\"inventoryId\":" + item + "}]");
    }

    @Test
    void splitsPaymentsIntoRevenueTaxCostAndProfit() throws Exception {
        long tire = addTire(50);
        long ticket = addTicket();
        // 400 minus a 10% discount is 360, plus 10% tax is 396
        send(200, shop + "/tickets/" + ticket, ticket(null, null,
            tires(tire, 4, 396, "{\"base\":400,\"kind\":\"discount\",\"value\":10,\"percent\":true,\"rate\":10}")));
        payAt("2026-03-02T12:00:00Z", ticket, 99);
        check(row(report("by=DAY&end=2026-03-10"), "2026-03-02"), 1, 90, 9, 50, 40);
        payAt("2026-03-03T12:00:00Z", ticket, 297);
        check(row(report("by=DAY&end=2026-03-10"), "2026-03-02"), 1, 90, 9, 50, 40); // the deposit hasn't changed
        check(row(report("by=MONTH&end=2026-03-10"), "2026-03-01"), 2, 360, 36, 200, 160);
    }

    @Test
    void countsSurchargesAndLosses() throws Exception {
        long tire = addTire(150);
        long ticket = addTicket();
        send(200, shop + "/tickets/" + ticket, ticket(null, null,
            tires(tire, 1, 121, "{\"base\":100,\"kind\":\"surcharge\",\"value\":10,\"rate\":10}"), line("Rotate", 20)));
        payAt("2026-03-02T12:00:00Z", ticket, 141);
        check(row(report("by=DAY&end=2026-03-10"), "2026-03-02"), 1, 130, 11, 150, -20);
    }

    @Test
    void oldProfitStaysTheSameWhenAnItemChanges() throws Exception {
        long tire = addTire(50);
        long ticket = addTicket();
        var two = ticket(null, null, tires(tire, 2, 200, "{}"));
        send(200, shop + "/tickets/" + ticket, two);
        payAt("2026-03-02T12:00:00Z", ticket, 200);
        saveItem(tire, 90);
        send(200, shop + "/tickets/" + ticket, two); // saving the ticket again keeps the first cost
        check(row(report("by=DAY&end=2026-03-02"), "2026-03-02"), 1, 200, 0, 100, 100);
        send(204, shop + "/inventory/" + tire + "/delete");
        send(200, shop + "/tickets/" + ticket, two);
        check(row(report("by=DAY&end=2026-03-02"), "2026-03-02"), 1, 200, 0, 100, 100);
    }

    @Test
    void aTicketLoweredAfterPaymentStillCountsAllTheMoney() throws Exception {
        long ticket = addTicket(100);
        payAt("2026-03-02T12:00:00Z", ticket, 100);
        send(200, shop + "/tickets/" + ticket, ticket(null, null, line("Rotate", 80)));
        check(row(report("by=DAY&end=2026-03-02"), "2026-03-02"), 1, 100, 0, 0, 100);
    }

    @Test
    void groupsByDayWeekAndMonthInTheShopsTimeZone() throws Exception {
        long ticket = addTicket(100);
        payAt("2026-03-02T03:00:00Z", ticket, 10); // still Sunday evening, March 1, in Detroit
        payAt("2026-03-02T15:00:00Z", ticket, 20); // Monday
        payAt("2026-04-01T12:00:00Z", ticket, 40);

        var days = report("by=DAY&end=2026-03-02");
        assertEquals(30, days.size());
        assertEquals("2026-02-01", days.get(0).get("start").stringValue());
        check(days.get(28), 1, 10, 0, 0, 10);
        check(days.get(29), 1, 20, 0, 0, 20);

        var weeks = report("by=WEEK&end=2026-03-04");
        assertEquals(12, weeks.size());
        check(row(weeks, "2026-02-23"), 1, 10, 0, 0, 10);
        check(row(weeks, "2026-03-02"), 1, 20, 0, 0, 20);

        var months = report("by=MONTH&end=2026-04-30");
        assertEquals("2025-05-01", months.get(0).get("start").stringValue());
        check(row(months, "2026-03-01"), 2, 30, 0, 0, 30);
        check(row(months, "2026-04-01"), 1, 40, 0, 0, 40);
    }

    @Test
    void endsTodayUnlessAskedOtherwise() throws Exception {
        pay(200, addTicket(100), 25);
        check(report("by=DAY").get(29), 1, 25, 0, 0, 25);
    }

    @Test
    void refusesBadRequestsAndOtherPeople() throws Exception {
        for (String query : new String[] {"by=YEAR&zone=UTC", "by=DAY&zone=Nowhere", "by=DAY", "by=DAY&zone=UTC&end=soon",
                "by=DAY&zone=UTC&end=1999-01-01", "by=DAY&zone=UTC&end=2101-01-01"}) {
            read(400, shop + "/reports/revenue?" + query);
        }
        as(register(), () -> read(404, shop + "/reports/revenue?by=DAY&zone=UTC"));
    }
}
