package com.treadbay.backend.service;

import com.treadbay.backend.dto.CustomerRequest;
import com.treadbay.backend.dto.CustomerResponse;
import com.treadbay.backend.model.Customer;
import com.treadbay.backend.repository.CustomerRepository;
import com.treadbay.backend.repository.SearchFilters;
import com.treadbay.backend.repository.ShopRepository;
import java.security.Principal;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CustomerService {

    private final CustomerRepository customers;
    private final ShopRepository shops;
    private final ShopAccess access;

    public CustomerService(CustomerRepository customers, ShopRepository shops, ShopAccess access) {
        this.customers = customers;
        this.shops = shops;
        this.access = access;
    }

    // matches a name, email or phone number
    public List<CustomerResponse> search(Long shopId, String q, Principal principal) {
        access.requireMember(shopId, principal);
        String text = q.trim();
        if (text.length() < 2) return List.of();
        String digits = text.matches("[0-9()+ .-]+") ? text.replaceAll("\\D", "") : "";
        return customers.findBy(SearchFilters.customersMatching(shopId, text, digits),
            found -> found.sortBy(Sort.by("name")).limit(10).all())
            .stream().map(CustomerResponse::from).toList();
    }

    public CustomerResponse get(Long shopId, Long customerId, Principal principal) {
        access.requireMember(shopId, principal);
        return customers.findByIdAndShopId(customerId, shopId).map(CustomerResponse::from)
            .orElseThrow(Errors::badRequest);
    }

    public CustomerResponse add(Long shopId, CustomerRequest request, Principal principal) {
        access.requireMember(shopId, principal);
        Customer customer = new Customer();
        customer.setShop(shops.getReferenceById(shopId));
        copyDetails(request, customer);
        return CustomerResponse.from(customers.save(customer));
    }

    public void edit(Long shopId, Long customerId, CustomerRequest request, Principal principal) {
        access.requireMember(shopId, principal);
        customers.findByIdAndShopId(customerId, shopId).ifPresent(customer -> copyDetails(request, customer));
    }

    private void copyDetails(CustomerRequest from, Customer to) {
        to.setName(from.fullName());
        to.setPhone(from.phone());
        to.setFirstName(from.firstName().trim());
        to.setLastName(from.lastName());
        to.setEmail(from.email());
        to.setAddress(from.address());
        to.setCity(from.city());
        to.setState(from.state());
        to.setZip(from.zip());
    }
}
