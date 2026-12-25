
package com.treadbay.backend.controller;

import com.treadbay.backend.dto.CreateShopRequest;
import com.treadbay.backend.dto.JoinShopRequest;
import com.treadbay.backend.service.ShopService;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shops")
public class ShopController {

    private final ShopService shopService;

    public ShopController(ShopService shopService) {
        this.shopService = shopService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> create(
        @Valid @RequestBody CreateShopRequest request,
        Principal principal
    ) {
        return Map.of("id", shopService.createShop(request, principal));
    }

    @PostMapping("/join")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void join(
        @Valid @RequestBody JoinShopRequest request,
        Principal principal
    ) {
        shopService.joinShop(request, principal);
    }

    @PostMapping("/{id}/default")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void select(
        @PathVariable Long id,
        Principal principal
    ) {
        shopService.selectDefaultShop(id, principal);
    }

    @PostMapping("/{id}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(
        @PathVariable Long id,
        Principal principal
    ) {
        shopService.leaveShop(id, principal);
    }
}
