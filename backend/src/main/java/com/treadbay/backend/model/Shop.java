package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "shops")
public class Shop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private String phone;

    @Column(name = "join_code")
    private String joinCode;

    @ElementCollection
    @CollectionTable(name = "shop_services", joinColumns = @JoinColumn(name = "shop_id"))
    @OrderColumn(name = "position")
    private List<CannedService> cannedServices = new ArrayList<>();

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getJoinCode() { return joinCode; }
    public void setJoinCode(String joinCode) { this.joinCode = joinCode; }
    public List<CannedService> getCannedServices() { return cannedServices; }
}
