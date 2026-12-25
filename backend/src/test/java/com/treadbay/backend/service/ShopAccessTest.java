package com.treadbay.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.treadbay.backend.model.Shop;
import com.treadbay.backend.model.User;
import com.treadbay.backend.repository.UserRepository;
import java.security.Principal;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class ShopAccessTest {

    private final UserRepository users = mock(UserRepository.class);
    private final Principal principal = () -> "a@b.com";

    private void memberOfShop(long id) {
        Shop shop = mock(Shop.class);
        when(shop.getId()).thenReturn(id);
        User user = mock(User.class);
        when(user.getShops()).thenReturn(Set.of(shop));
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));
    }

    @Test
    void allowsAMember() {
        memberOfShop(1);
        assertDoesNotThrow(() -> new ShopAccess(users).requireMember(1L, principal));
    }

    @Test
    void hidesOtherShops() {
        memberOfShop(1);
        assertThrows(ResponseStatusException.class, () -> new ShopAccess(users).requireMember(2L, principal));
    }
}
