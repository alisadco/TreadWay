package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "tickets")
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shop_id")
    private Shop shop;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;

    private String description;

    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "odo_in")
    private Integer odoIn;

    @Column(name = "odo_out")
    private Integer odoOut;

    @ElementCollection
    @CollectionTable(name = "ticket_services", joinColumns = @JoinColumn(name = "ticket_id"))
    @OrderColumn(name = "position")
    @BatchSize(size = 200) // reports read many tickets at once
    private List<ServiceLine> services = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "ticket_tags", joinColumns = @JoinColumn(name = "ticket_id"))
    @OrderColumn(name = "position")
    @BatchSize(size = 200) // the ticket list loads tags and payments in bulk
    private List<TicketTag> tags = new ArrayList<>();

    @OneToMany(mappedBy = "ticket")
    @OrderBy("id")
    @BatchSize(size = 200)
    private List<TicketPayment> payments = new ArrayList<>();

    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    public Long getId() { return id; }
    public void setShop(Shop shop) { this.shop = shop; }
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }
    public Integer getOdoIn() { return odoIn; }
    public void setOdoIn(Integer odoIn) { this.odoIn = odoIn; }
    public Integer getOdoOut() { return odoOut; }
    public void setOdoOut(Integer odoOut) { this.odoOut = odoOut; }
    public List<ServiceLine> getServices() { return services; }
    public List<TicketTag> getTags() { return tags; }
    public List<TicketPayment> getPayments() { return payments; }
    public Instant getCreatedAt() { return createdAt; }

    public BigDecimal paid() {
        return payments.stream().map(TicketPayment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal balance() {
        return total.subtract(paid());
    }

    public boolean isFullyPaid() {
        return total.signum() > 0 && balance().signum() <= 0;
    }

    public void replaceServices(List<ServiceLine> lines) {
        services.clear();
        services.addAll(lines);
    }

    public void replaceTags(List<TicketTag> newTags) {
        tags.clear();
        tags.addAll(newTags);
    }
}
