package com.treadbay.backend.repository;

import com.treadbay.backend.model.Customer;
import com.treadbay.backend.model.Ticket;
import com.treadbay.backend.model.Vehicle;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/** Searches that are too flexible for a repository method name. */
public final class SearchFilters {

    private SearchFilters() {}

    /** Customers whose name or email contains the text, or whose phone contains the digits (if any). */
    public static Specification<Customer> customersMatching(Long shopId, String text, String digits) {
        return (customer, query, cb) -> {
            List<Predicate> matches = new ArrayList<>();
            matches.add(contains(cb, customer.get("name"), text));
            matches.add(contains(cb, customer.get("email"), text));
            if (!digits.isEmpty()) {
                Expression<String> phoneDigits = cb.function("regexp_replace", String.class, customer.get("phone"),
                    cb.literal("[^0-9]"), cb.literal(""), cb.literal("g"));
                matches.add(contains(cb, phoneDigits, digits));
            }
            return cb.and(cb.equal(customer.get("shop").get("id"), shopId), cb.or(matches.toArray(Predicate[]::new)));
        };
    }

    /** Cars whose description contains the text, or whose plate or VIN contains the code (if any). */
    public static Specification<Vehicle> vehiclesMatching(Long shopId, String text, String code) {
        return (vehicle, query, cb) -> {
            List<Predicate> matches = new ArrayList<>();
            Expression<String> description = cb.function("concat_ws", String.class, cb.literal(" "),
                vehicle.get("color"), vehicle.get("modelYear"), vehicle.get("make"), vehicle.get("model"),
                vehicle.get("trimLevel"));
            matches.add(contains(cb, description, text));
            if (!code.isEmpty()) {
                matches.add(contains(cb, vehicle.get("plate"), code));
                matches.add(contains(cb, vehicle.get("vin"), code));
            }
            return cb.and(cb.equal(vehicle.get("shop").get("id"), shopId), cb.or(matches.toArray(Predicate[]::new)));
        };
    }

    /** A shop's tickets, limited to one customer or car when those are given. */
    public static Specification<Ticket> tickets(Long shopId, Long customerId, Long vehicleId) {
        return (ticket, query, cb) -> {
            List<Predicate> rules = new ArrayList<>();
            rules.add(cb.equal(ticket.get("shop").get("id"), shopId));
            if (customerId != null) rules.add(cb.equal(ticket.get("customer").get("id"), customerId));
            if (vehicleId != null) rules.add(cb.equal(ticket.get("vehicle").get("id"), vehicleId));
            return cb.and(rules.toArray(Predicate[]::new));
        };
    }

    // ignores case; % and _ in the text are ordinary characters
    private static Predicate contains(CriteriaBuilder cb, Expression<String> field, String text) {
        String escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return cb.like(cb.lower(field), cb.lower(cb.literal("%" + escaped + "%")), '\\');
    }
}
