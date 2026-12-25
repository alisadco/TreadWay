package com.treadbay.backend.service;

import com.treadbay.backend.dto.CannedServiceDto;
import com.treadbay.backend.dto.CatalogRequest;
import com.treadbay.backend.model.CannedService;
import com.treadbay.backend.repository.ShopRepository;
import java.security.Principal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The shop's list of ready-made services. */
@Service
@Transactional
public class CatalogService {

    private final ShopRepository shops;
    private final ShopAccess access;

    public CatalogService(ShopRepository shops, ShopAccess access) {
        this.shops = shops;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public List<CannedServiceDto> list(Long shopId, Principal principal) {
        access.requireMember(shopId, principal);
        return shops.getReferenceById(shopId).getCannedServices().stream().map(CannedServiceDto::from).toList();
    }

    // replaces the shop's whole list
    public void save(Long shopId, CatalogRequest request, Principal principal) {
        access.requireMember(shopId, principal);
        List<CannedService> services = shops.getReferenceById(shopId).getCannedServices();
        services.clear();
        services.addAll(request.services().stream().map(CannedServiceDto::toCannedService).toList());
    }
}
