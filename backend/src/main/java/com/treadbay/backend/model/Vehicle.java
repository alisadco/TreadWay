package com.treadbay.backend.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Entity
@Table(name = "vehicles")
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shop_id")
    private Shop shop;

    private String vin;

    @Column(name = "model_year")
    private Integer modelYear;

    private String make;

    private String model;

    @Column(name = "trim_level")
    private String trimLevel;

    private String color;

    private String plate;

    @Column(name = "plate_state")
    private String plateState;

    @ManyToMany(mappedBy = "vehicles")
    @OrderBy("name")
    private Set<Customer> owners = new HashSet<>();

    public Long getId() { return id; }
    public Shop getShop() { return shop; }
    public void setShop(Shop shop) { this.shop = shop; }
    public String getVin() { return vin; }
    public void setVin(String vin) { this.vin = vin; }
    public Integer getModelYear() { return modelYear; }
    public void setModelYear(Integer modelYear) { this.modelYear = modelYear; }
    public String getMake() { return make; }
    public void setMake(String make) { this.make = make; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getTrimLevel() { return trimLevel; }
    public void setTrimLevel(String trimLevel) { this.trimLevel = trimLevel; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public String getPlate() { return plate; }
    public void setPlate(String plate) { this.plate = plate; }
    public String getPlateState() { return plateState; }
    public void setPlateState(String plateState) { this.plateState = plateState; }
    public Set<Customer> getOwners() { return owners; }

    /** Such as "Red 2019 Honda Civic EX". */
    public String describe() {
        return join(color, modelYear, make, model, trimLevel);
    }

    /** Such as "MI ABC123", or null when the car has no plate. */
    public String fullPlate() {
        String text = join(plateState, plate);
        return text.isEmpty() ? null : text;
    }

    private static String join(Object... parts) {
        return Stream.of(parts).filter(Objects::nonNull).map(Object::toString).collect(Collectors.joining(" "));
    }
}
