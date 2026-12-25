package com.treadbay.backend.controller;

import com.treadbay.backend.dto.ShopProfileRequest;
import com.treadbay.backend.dto.ShopProfileResponse;
import com.treadbay.backend.service.ShopProfileService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/profile")
public class ShopProfileController {

    private final ShopProfileService profileService;

    public ShopProfileController(ShopProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ShopProfileResponse get(@PathVariable Long shopId, Principal principal) {
        return profileService.get(shopId, principal);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody ShopProfileRequest request, Principal principal) {
        profileService.save(shopId, request, principal);
    }
}
