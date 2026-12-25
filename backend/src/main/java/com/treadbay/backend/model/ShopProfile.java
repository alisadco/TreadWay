package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * The details printed on receipts. It shares the shops table with Shop but is kept apart
 * so the logo, which can be large, is only loaded when it is needed.
 */
@Entity
@Table(name = "shops")
public class ShopProfile {

    @Id
    private Long id;

    @Column(updatable = false)
    private String name;

    private String phone;

    private String address;

    private String logo;

    @Column(name = "tax_rate")
    private BigDecimal taxRate;

    @Column(name = "tax_labor")
    private boolean taxLabor;

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getLogo() { return logo; }
    public void setLogo(String logo) { this.logo = logo; }
    public BigDecimal getTaxRate() { return taxRate; }
    public void setTaxRate(BigDecimal taxRate) { this.taxRate = taxRate; }
    public boolean isTaxLabor() { return taxLabor; }
    public void setTaxLabor(boolean taxLabor) { this.taxLabor = taxLabor; }
}
