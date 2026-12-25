package com.treadbay.backend.service;

import com.treadbay.backend.dto.ShopProfileRequest;
import com.treadbay.backend.dto.ShopProfileResponse;
import com.treadbay.backend.model.ShopProfile;
import com.treadbay.backend.repository.ShopProfileRepository;
import java.security.Principal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ShopProfileService {

    private final ShopProfileRepository profiles;
    private final ShopAccess access;

    public ShopProfileService(ShopProfileRepository profiles, ShopAccess access) {
        this.profiles = profiles;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public ShopProfileResponse get(Long shopId, Principal principal) {
        access.requireMember(shopId, principal);
        return ShopProfileResponse.from(profiles.findById(shopId).orElseThrow());
    }

    // tax settings that are left out keep their current value
    public void save(Long shopId, ShopProfileRequest request, Principal principal) {
        access.requireMember(shopId, principal);
        ShopProfile profile = profiles.findById(shopId).orElseThrow();
        profile.setPhone(request.phone());
        profile.setAddress(request.address());
        profile.setLogo(request.logo());
        if (request.taxRate() != null) profile.setTaxRate(request.taxRate());
        if (request.taxLabor() != null) profile.setTaxLabor(request.taxLabor());
    }
}
