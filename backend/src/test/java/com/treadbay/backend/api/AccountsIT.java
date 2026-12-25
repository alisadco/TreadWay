package com.treadbay.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;

class AccountsIT extends ApiTest {

    private void logIn(String address, String password, int expected) throws Exception {
        mvc.perform(formLogin("/api/auth/login").userParameter("email").user(address).password(password))
            .andExpect(status().is(expected));
    }

    @Test
    void healthNeedsNoAccount() throws Exception {
        email = null;
        read(200, "/api/health");
    }

    @Test
    void logsInAndOut() throws Exception {
        logIn(" " + email.toUpperCase() + " ", "password123", 204);
        logIn(email, "wrong-password", 401);
        logIn("nobody@example.com", "password123", 401);
        mvc.perform(post("/api/auth/logout").with(csrf())).andExpect(status().isNoContent());
    }

    @Test
    void anEmailCanOnlyRegisterOnce() throws Exception {
        var again = Map.of("email", email.toUpperCase(), "password", "password123", "fullName", "Sam");
        assertEquals("That email already has an account.",
            send(409, "/api/auth/register", again).get("message").stringValue());
    }

    @Test
    void strangersAreRefused() throws Exception {
        email = null;
        read(401, "/api/auth/me");
        email = "deleted@example.com"; // signed in, but the account is gone
        read(401, "/api/auth/me");
        read(404, shop + "/board");
        send(401, "/api/shops", Map.of("name", "Shop"));
    }

    @Test
    void meListsShops() throws Exception {
        var me = read(200, "/api/auth/me");
        assertEquals("Sam", me.get("fullName").stringValue());
        assertEquals("Tires", me.get("shops").get(0).get("name").stringValue());
        as(register(), () -> assertTrue(read(200, "/api/auth/me").get("defaultShopId").isNull()));
    }

    @Test
    void joinsSwitchesAndLeavesShops() throws Exception {
        String code = read(200, "/api/auth/me").get("shops").get(0).get("joinCode").stringValue();
        long first = Long.parseLong(shop.substring(shop.lastIndexOf('/') + 1));
        as(register(), () -> {
            long own = send(201, "/api/shops", Map.of("name", "Own")).get("id").asLong();
            read(404, shop + "/board"); // not a member yet
            send(404, "/api/shops/join", Map.of("code", "AAAAAAAA"));
            send(204, "/api/shops/join", Map.of("code", code.toLowerCase()));
            assertEquals(first, read(200, "/api/auth/me").get("defaultShopId").asLong());
            read(200, shop + "/board");

            send(204, "/api/shops/" + own + "/default");
            send(404, "/api/shops/999999/default");
            send(204, "/api/shops/" + first + "/leave"); // the default stays, since another shop was left
            assertEquals(own, read(200, "/api/auth/me").get("defaultShopId").asLong());
            send(204, "/api/shops/" + own + "/leave");
            assertTrue(read(200, "/api/auth/me").get("defaultShopId").isNull());
            send(404, "/api/shops/" + own + "/leave");
        });
    }

    @Test
    void badInputIsExplained() throws Exception {
        var error = send(400, "/api/shops", Map.of("name", "", "phone", "12"));
        assertEquals("Name is required.", error.get("fields").get("name").stringValue());
        assertEquals("Phone must be a 10-digit US or Canadian number.", error.get("fields").get("phone").stringValue());
        assertTrue(send(400, "/api/shops", "{oops").get("message").stringValue().contains("could not be read"));
        assertEquals("Search can have at most 100 characters.",
            read(400, shop + "/cars?q={q}", "a".repeat(101)).get("message").stringValue());
    }
}
