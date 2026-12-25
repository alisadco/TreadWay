package com.treadbay.backend.controller;

import com.treadbay.backend.dto.CustomerRequest;
import com.treadbay.backend.dto.CustomerResponse;
import com.treadbay.backend.service.CustomerService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public List<CustomerResponse> search(@PathVariable Long shopId, @RequestParam @Size(max = 100) String q,
            Principal principal) {
        return customerService.search(shopId, q, principal);
    }

    @GetMapping("/{customerId}")
    public CustomerResponse get(@PathVariable Long shopId, @PathVariable Long customerId, Principal principal) {
        return customerService.get(shopId, customerId, principal);
    }

    @PostMapping
    public CustomerResponse add(@PathVariable Long shopId, @Valid @RequestBody CustomerRequest request,
            Principal principal) {
        return customerService.add(shopId, request, principal);
    }

    @PostMapping("/{customerId}")
    public void edit(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody CustomerRequest request, Principal principal) {
        customerService.edit(shopId, customerId, request, principal);
    }
}
