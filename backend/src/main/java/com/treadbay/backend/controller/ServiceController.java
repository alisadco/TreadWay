package com.treadbay.backend.controller;

import com.treadbay.backend.dto.CannedServiceDto;
import com.treadbay.backend.dto.CatalogRequest;
import com.treadbay.backend.service.CatalogService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/services")
public class ServiceController {

    private final CatalogService catalogService;

    public ServiceController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public List<CannedServiceDto> list(@PathVariable Long shopId, Principal principal) {
        return catalogService.list(shopId, principal);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody CatalogRequest request, Principal principal) {
        catalogService.save(shopId, request, principal);
    }
}
