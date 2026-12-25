package com.treadbay.backend.service;

import com.treadbay.backend.repository.UserRepository;
import java.security.Principal;
import org.springframework.stereotype.Component;

/** The one place that decides whether a signed-in person may use a shop. */
@Component
public class ShopAccess {

    private final UserRepository users;

    public ShopAccess(UserRepository users) {
        this.users = users;
    }

    public void requireMember(Long shopId, Principal principal) {
        boolean member = users.findByEmail(principal.getName())
            .map(u -> u.getShops().stream().anyMatch(s -> s.getId().equals(shopId)))
            .orElse(false);
        if (!member) throw Errors.notFound();
    }
}
