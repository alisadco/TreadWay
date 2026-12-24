package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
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

    @ManyToMany(mappedBy = "shops")
    private Set<User> users = new HashSet<>();

    @OneToMany(mappedBy = "shop")
    private List<Ticket> tickets = new ArrayList<>();

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getJoinCode() { return joinCode; }
    public void setJoinCode(String joinCode) { this.joinCode = joinCode; }
    public Set<User> getUsers() { return users; }
    public List<Ticket> getTickets() { return tickets; }
}
