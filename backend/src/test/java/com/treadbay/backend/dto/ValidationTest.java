package com.treadbay.backend.dto;

import static org.junit.jupiter.api.Assertions.*;

import com.treadbay.backend.dto.BoardDto.ColumnDto;
import com.treadbay.backend.dto.BoardDto.PlacementDto;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Mirrors frontend/src/components/validate.test.jsx: both sides must agree on what is allowed. */
class ValidationTest {

    private static final Validator VALIDATOR = Validation.buildDefaultValidatorFactory().getValidator();
    private static final BigDecimal ONE = BigDecimal.ONE;

    private static void ok(Object request) {
        assertEquals(List.of(), VALIDATOR.validate(request).stream().map(Object::toString).toList());
    }

    private static void bad(Object request) {
        assertFalse(VALIDATOR.validate(request).isEmpty(), () -> "should be refused: " + request);
    }

    private static CustomerRequest customer(String phone, String email, String state, String zip) {
        return new CustomerRequest("Sam", null, phone, email, null, null, state, zip);
    }

    private static CarDto car(int year, String vin, String plate, String state) {
        return new CarDto(null, year, "Honda", "Civic", null, null, plate, state, vin);
    }

    private static ServiceLineDto line(String items, String extra) {
        return new ServiceLineDto("Tires", ONE, items, extra);
    }

    @ParameterizedTest
    @ValueSource(strings = {"3135550142", "(313) 555-0142", "313.555.0142", "+1 313 555 0142", "1-313-555-0142"})
    void goodPhones(String phone) {
        ok(customer(phone, "", "", ""));
        ok(new CreateShopRequest("Shop", phone));
    }

    @ParameterizedTest
    @ValueSource(strings = {"   ", "555-0142", "113-555-0142", "313-555-01421", "313-555-CARS"})
    void badPhones(String phone) {
        bad(customer(phone, null, null, null));
        bad(new CreateShopRequest("Shop", phone));
        bad(new ShopProfileRequest(phone, null, null, null, null));
    }

    @Test
    void contactDetails() {
        ok(customer("3135550142", "sam@home.com", "MI", "48201-1234"));
        ok(customer("3135550142", null, null, "N9A 1A1"));
        bad(customer("", null, null, null));
        bad(customer("3135550142", "sam@home", null, null));
        bad(customer("3135550142", null, "M1", null));
        bad(customer("3135550142", null, null, "4820"));
    }

    @Test
    void cars() {
        ok(car(2019, null, null, null));
        ok(car(2019, "1hgcm82633a004352", "ABC 123", "MI"));
        ok(car(1969, "124379N500001", "", ""));
        bad(car(2019, "1HGCM82633A00435", null, null));
        bad(car(2019, "OHGCM82633A004352", null, null));
        bad(car(1899, null, null, null));
        bad(car(2999, null, null, null));
        bad(car(2019, null, "AB#1", null));
        bad(car(2019, null, null, "Mich"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"[]", "[{\"kind\":\"part\",\"name\":\"Tire\",\"qty\":4,\"price\":99.99,\"inventoryId\":7}]",
        "[{\"kind\":\"labor\",\"name\":\"Labor\",\"qty\":0.133333,\"price\":150,\"charge\":20}]",
        "[{\"kind\":\"part\",\"name\":\"Tire\",\"qty\":4,\"price\":1,\"inventoryId\":null}]"})
    void goodItems(String items) {
        ok(line(items, null));
        ok(new CannedServiceDto("Tires", items));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "nope", "{}", "[] x", "[null]", "[1]", "[{\"kind\":\"gift\",\"name\":\"a\",\"qty\":1,\"price\":1}]",
        "[{\"kind\":\"misc\",\"name\":\" \",\"qty\":1,\"price\":1}]", "[{\"kind\":\"misc\",\"name\":\"a\",\"qty\":-1,\"price\":1}]",
        "[{\"kind\":\"misc\",\"name\":\"a\",\"qty\":1,\"price\":\"1\"}]", "[{\"kind\":\"misc\",\"name\":\"a\",\"qty\":1}]",
        "[{\"kind\":\"misc\",\"name\":\"a\",\"qty\":1,\"price\":1000000}]", "[{\"kind\":5,\"name\":\"a\",\"qty\":1,\"price\":1}]",
        "[{\"kind\":\"misc\",\"qty\":1,\"price\":1}]", "[{\"kind\":\"misc\",\"name\":5,\"qty\":1,\"price\":1}]",
        "[{\"kind\":\"part\",\"name\":\"a\",\"qty\":1,\"price\":1,\"inventoryId\":\"x\"}]",
        "[{\"kind\":\"part\",\"name\":\"a\",\"qty\":1,\"price\":1,\"inventoryId\":1e30}]",
        "[{\"kind\":\"part\",\"name\":\"a\",\"qty\":1,\"price\":1,\"inventoryId\":99999999999999999999}]"})
    void badItems(String items) {
        bad(line(items, null));
        bad(new CannedServiceDto("Tires", items));
    }

    @Test
    void itemNamesHaveALimit() {
        String item = "[{\"kind\":\"misc\",\"name\":\"%s\",\"qty\":1,\"price\":1}]";
        ok(line(item.formatted("a".repeat(200)), null));
        bad(line(item.formatted("a".repeat(201)), null));
    }

    @Test
    void missingValuesAreReportedOnceNotAsCrashes() {
        assertEquals(1, VALIDATOR.validate(new CarDto(null, null, "Honda", "Civic", null, null, null, null, null)).size());
        ok(car(2019, " ", null, null));
        bad(new CarDto(null, null, "Honda", "Civic", null, null, null, null, "123"));
        bad(new RegisterRequest("a@b.com", null, "Sam"));
        bad(new InventoryItemDto(null, "Tire", ONE, ONE, ONE, null, ONE));
        bad(new InventoryItemDto(null, "Tire", ONE, ONE, ONE, ONE, null));
        bad(new BoardDto(null, null));
        bad(new BoardDto(List.of(new ColumnDto("a", null)), List.of()));
    }

    @Test
    void discounts() {
        ok(line(null, "{\"value\":100,\"percent\":true}")); // a discount unless it says otherwise
        bad(line(null, "{\"value\":101,\"percent\":true}"));
        bad(line(null, "nope"));
        bad(line(null, "{\"kind\":5}"));
        ok(line(null, "{}"));
        ok(line(null, "{\"base\":5,\"kind\":\"discount\",\"value\":100,\"percent\":true,\"rate\":6,\"taxLabor\":false}"));
        ok(line(null, "{\"kind\":\"surcharge\",\"value\":150,\"percent\":true}"));
        ok(line(null, "{\"kind\":\"discount\",\"value\":150,\"percent\":false}")); // dollars, not percent
        bad(line(null, "{\"kind\":\"discount\",\"value\":101,\"percent\":true}"));
        bad(line(null, "{\"kind\":\"gift\",\"value\":1}"));
        bad(line(null, "{\"value\":-1}"));
        bad(line(null, "[]"));
    }

    @Test
    void tickets() {
        ok(new TicketUpdateRequest(null, null, List.of(line("[]", "{}")), 5, 5, List.of(new TagDto("Rush", "#1d4ed8"))));
        bad(new TicketUpdateRequest(null, null, List.of(), 5, 4, List.of()));
        bad(new TicketUpdateRequest(null, null, List.of(), 10_000_000, null, List.of()));
        bad(new TicketUpdateRequest(null, null, List.of(), null, null, List.of(new TagDto("Rush", "red"))));
        bad(new PaymentRequest("CASH", new BigDecimal("1.005")));
        bad(new PaymentRequest("CHECK", ONE));
    }

    @Test
    void stock() {
        ok(new InventoryItemDto(null, "Tire", ONE, ONE, ONE.negate(), ONE, ONE));
        bad(new InventoryItemDto(null, "Tire", ONE.negate(), ONE, ONE, ONE, ONE));
        bad(new InventoryItemDto(null, "Tire", ONE, ONE, ONE, ONE, BigDecimal.ZERO));
    }

    @Test
    void boards() {
        var a = new ColumnDto("a", "Waiting");
        var one = new PlacementDto(1L, "a");
        ok(new BoardDto(List.of(a, new ColumnDto("b", "Working")), List.of(one)));
        bad(new BoardDto(List.of(a, new ColumnDto("b", " waiting")), List.of()));
        bad(new BoardDto(List.of(a, new ColumnDto("a", "Working")), List.of()));
        bad(new BoardDto(List.of(a), List.of(one, one)));
    }

    @Test
    void accounts() {
        ok(new RegisterRequest("a@b.com", "password", "Sam"));
        bad(new RegisterRequest("a@b", "password", "Sam"));
        bad(new RegisterRequest("a@b.com", "short", "Sam"));
        bad(new RegisterRequest("a@b.com", "é".repeat(40), "Sam"));
        bad(new RegisterRequest("a@b.com", "password", " "));
        ok(new JoinShopRequest("abcd2345"));
        bad(new JoinShopRequest("abc"));
        bad(new ConsentRequest(null));
        bad(new MessageRequest(" "));
    }
}
