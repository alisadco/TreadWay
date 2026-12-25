package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import org.junit.jupiter.api.Test;

class CustomersAndCarsIT extends ApiTest {

    private static final String VIN = "1HGCM82633A004352";

    private int found(String path, String q) throws Exception {
        return read(200, shop + path + "?q={q}", q).size();
    }

    @Test
    void savesAndEditsACustomer() throws Exception {
        var saved = send(200, shop + "/customers", Map.of("firstName", " Ann ", "lastName", "Lee", "phone", "313-555-0101",
            "email", "ann@example.com", "state", "MI", "zip", "48201"));
        assertEquals("Ann Lee", saved.get("name").stringValue());
        String path = shop + "/customers/" + saved.get("id");
        send(200, path, Map.of("firstName", "Anna", "phone", "3135550102"));
        assertEquals("Anna", read(200, path).get("name").stringValue());
        assertTrue(read(200, path).get("email").isNull());
        read(400, shop + "/customers/999999");
        send(200, shop + "/customers/999999", Map.of("firstName", "Anna", "phone", "3135550102")); // nothing to change
    }

    @Test
    void searchesCustomers() throws Exception {
        addCustomer("100% Ann_", "(313) 555-0177");
        assertEquals(0, found("/customers", "a"));
        assertEquals(1, found("/customers", "ANN"));
        assertEquals(1, found("/customers", "5550177"));
        assertEquals(1, found("/customers", "0% a"));
        assertEquals(1, found("/customers", "n_"));
        assertEquals(0, found("/customers", "%%"));
        assertEquals(0, found("/customers", "--"));
    }

    @Test
    void savesAndEditsACar() throws Exception {
        long owner = addCustomer("Ann", "3135550101");
        long id = addCar(owner, civic(VIN.toLowerCase()));
        var car = read(200, shop + "/customers/" + owner).get("cars").get(0);
        assertEquals("Honda", car.get("make").stringValue());
        assertEquals("ABC123", car.get("plate").stringValue());
        assertEquals(VIN, car.get("vin").stringValue());

        // no plate means no plate state either; a car may keep its own VIN
        send(200, shop + "/cars/" + id, Map.of("year", 2020, "make", "Honda", "model", "Fit", "plateState", "MI", "vin", VIN));
        car = read(200, shop + "/customers/" + owner).get("cars").get(0);
        assertEquals("Fit", car.get("model").stringValue());
        assertTrue(car.get("plateState").isNull());
        send(200, shop + "/cars/999999", Map.of("year", 2020, "make", "Honda", "model", "Fit")); // nothing to change
        send(400, shop + "/customers/999999/cars", civic(""));
    }

    @Test
    void aVinBelongsToOneCar() throws Exception {
        long owner = addCustomer("Ann", "3135550101");
        addCar(owner, civic(VIN));
        long other = addCar(owner, Map.of("year", 2001, "make", "Kia", "model", "Rio"));
        send(409, shop + "/customers/" + owner + "/cars", civic(VIN));
        send(409, shop + "/cars/" + other, civic(VIN));
    }

    @Test
    void searchesCars() throws Exception {
        addCar(addCustomer("Ann", "3135550101"), civic(VIN));
        assertEquals(0, found("/cars", "a"));
        assertEquals(1, found("/cars", "abc 123"));
        assertEquals(1, found("/cars", "004352"));
        assertEquals(1, found("/cars", "2019 honda"));
        assertEquals(0, found("/cars", "--"));
        assertEquals("Ann", read(200, shop + "/cars?q=civic").get(0).get("owners").get(0).get("name").stringValue());
    }

    @Test
    void aCarCanHaveSeveralOwners() throws Exception {
        long ann = addCustomer("Ann", "3135550101");
        long bob = addCustomer("Bob", "3135550102");
        long car = addCar(ann, civic(VIN));
        String bobsCar = shop + "/customers/" + bob + "/cars/" + car;
        send(200, bobsCar);
        send(200, bobsCar); // adding twice changes nothing
        assertEquals(1, read(200, shop + "/customers/" + bob).get("cars").size());
        send(200, bobsCar + "/remove");
        assertEquals(0, read(200, shop + "/customers/" + bob).get("cars").size());
        assertEquals(1, read(200, shop + "/customers/" + ann).get("cars").size());
        send(400, shop + "/customers/" + bob + "/cars/999999");
    }
}
