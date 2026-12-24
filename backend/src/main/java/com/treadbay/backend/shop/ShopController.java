package com.treadbay.backend.shop;

import com.treadbay.backend.model.Shop;
import com.treadbay.backend.model.User;
import com.treadbay.backend.repository.ShopRepository;
import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.security.SecureRandom;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/shops")
public class ShopController {

    public record CreateShopRequest(@NotBlank @Size(max = 120) String name, @Size(max = 30) String phone) {}
    public record JoinShopRequest(@NotBlank @Size(max = 8) String code) {}

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();
    private final ShopRepository shops;
    private final UserRepository users;

    public ShopController(ShopRepository shops, UserRepository users) {
        this.shops = shops;
        this.users = users;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public void create(@Valid @RequestBody CreateShopRequest request, Principal principal) {
        Shop shop = new Shop();
        shop.setName(request.name().trim());
        shop.setPhone(request.phone());
        shop.setJoinCode(newCode());
        addMember(principal, shops.save(shop));
    }

    @PostMapping("/join")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void join(@Valid @RequestBody JoinShopRequest request, Principal principal) {
        Shop shop = shops.findByJoinCode(request.code().trim().toUpperCase())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        addMember(principal, shop);
    }

    @PostMapping("/{id}/default")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void select(@PathVariable Long id, Principal principal) {
        User user = users.findByEmail(principal.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        // only shops this user belongs to can be selected
        Shop shop = user.getShops().stream()
            .filter(s -> s.getId().equals(id))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        user.setDefaultShop(shop);
    }

    @PostMapping("/{id}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void leave(@PathVariable Long id, Principal principal) {
        User user = users.findByEmail(principal.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        Shop shop = user.getShops().stream()
            .filter(s -> s.getId().equals(id))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        user.getShops().remove(shop);
        // if the default shop was removed, pick another one (or none)
        if (user.getDefaultShop() != null && user.getDefaultShop().getId().equals(id)) {
            user.setDefaultShop(user.getShops().stream().findFirst().orElse(null));
        }
    }

    private void addMember(Principal principal, Shop shop) {
        User user = users.findByEmail(principal.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        user.getShops().add(shop);
        user.setDefaultShop(shop);
    }

    private String newCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            code.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        return code.toString();
    }
}
