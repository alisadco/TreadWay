
package com.treadbay.backend.service;

import com.treadbay.backend.dto.CreateShopRequest;
import com.treadbay.backend.dto.JoinShopRequest;
import com.treadbay.backend.model.Shop;
import com.treadbay.backend.model.User;
import com.treadbay.backend.repository.ShopRepository;
import com.treadbay.backend.repository.UserRepository;
import java.security.Principal;
import java.security.SecureRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShopService {

    private static final String CODE_CHARS =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final SecureRandom random = new SecureRandom();

    private final ShopRepository shops;
    private final UserRepository users;

    public ShopService(ShopRepository shops, UserRepository users) {
        this.shops = shops;
        this.users = users;
    }

    @Transactional
    public Long createShop(
        CreateShopRequest request,
        Principal principal
    ) {
        Shop shop = new Shop();
        shop.setName(request.name().trim());
        shop.setPhone(request.phone());
        shop.setJoinCode(newCode());

        Shop savedShop = shops.save(shop);

        addMember(principal, savedShop);
        return savedShop.getId();
    }

    @Transactional
    public void joinShop(
        JoinShopRequest request,
        Principal principal
    ) {
        Shop shop = shops.findByJoinCode(
            request.code().trim().toUpperCase()
        ).orElseThrow(Errors::notFound);

        addMember(principal, shop);
    }

    @Transactional
    public void selectDefaultShop(Long id, Principal principal) {
        User user = getUser(principal);

        Shop shop = findShop(user, id);

        user.setDefaultShop(shop);
    }

    @Transactional
    public void leaveShop(Long id, Principal principal) {
        User user = getUser(principal);

        Shop shop = findShop(user, id);

        user.getShops().remove(shop);

        if (user.getDefaultShop() != null
            && user.getDefaultShop().getId().equals(id)) {

            user.setDefaultShop(
                user.getShops().stream().findFirst().orElse(null)
            );
        }
    }

    private void addMember(Principal principal, Shop shop) {
        User user = getUser(principal);

        user.getShops().add(shop);
        user.setDefaultShop(shop);
    }

    // only finds shops the user belongs to
    private Shop findShop(User user, Long id) {
        return user.getShops().stream()
            .filter(s -> s.getId().equals(id))
            .findFirst()
            .orElseThrow(Errors::notFound);
    }

    private User getUser(Principal principal) {
        return users.findByEmail(principal.getName())
            .orElseThrow(Errors::unauthorized);
    }

    private String newCode() {
        StringBuilder code = new StringBuilder();

        for (int i = 0; i < 8; i++) {
            code.append(
                CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length()))
            );
        }

        return code.toString();
    }
}
