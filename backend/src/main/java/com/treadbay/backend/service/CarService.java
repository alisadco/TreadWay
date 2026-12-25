package com.treadbay.backend.service;

import com.treadbay.backend.dto.CarDto;
import com.treadbay.backend.dto.CarMatchResponse;
import com.treadbay.backend.model.Customer;
import com.treadbay.backend.model.Vehicle;
import com.treadbay.backend.repository.CustomerRepository;
import com.treadbay.backend.repository.SearchFilters;
import com.treadbay.backend.repository.ShopRepository;
import com.treadbay.backend.repository.VehicleRepository;
import java.security.Principal;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CarService {

    private final VehicleRepository vehicles;
    private final CustomerRepository customers;
    private final ShopRepository shops;
    private final ShopAccess access;

    public CarService(VehicleRepository vehicles, CustomerRepository customers, ShopRepository shops,
            ShopAccess access) {
        this.vehicles = vehicles;
        this.customers = customers;
        this.shops = shops;
        this.access = access;
    }

    // matches a plate, VIN, or words such as "2019 Honda"
    public List<CarMatchResponse> search(Long shopId, String q, Principal principal) {
        access.requireMember(shopId, principal);
        String text = q.trim();
        if (text.length() < 2) return List.of();
        return vehicles.findBy(SearchFilters.vehiclesMatching(shopId, text, cleanCode(q)),
            found -> found.sortBy(Sort.by("id").descending()).limit(10).all())
            .stream().map(CarMatchResponse::from).toList();
    }

    public CarDto add(Long shopId, Long customerId, CarDto car, Principal principal) {
        access.requireMember(shopId, principal);
        Customer owner = lockCustomer(shopId, customerId);
        requireUnusedVin(shopId, null, car);
        Vehicle vehicle = new Vehicle();
        vehicle.setShop(shops.getReferenceById(shopId));
        copyDetails(car, vehicle);
        vehicles.save(vehicle);
        owner.getVehicles().add(vehicle);
        return new CarDto(vehicle.getId(), car.year(), car.make(), car.model(), car.trim(), car.color(),
            cleanCode(car.plate()), car.plateState(), vehicle.getVin());
    }

    public void edit(Long shopId, Long carId, CarDto car, Principal principal) {
        access.requireMember(shopId, principal);
        requireUnusedVin(shopId, carId, car);
        vehicles.findByIdAndShopId(carId, shopId).ifPresent(vehicle -> copyDetails(car, vehicle));
    }

    // adds an existing car to another owner
    public void addOwner(Long shopId, Long customerId, Long carId, Principal principal) {
        access.requireMember(shopId, principal);
        Customer owner = lockCustomer(shopId, customerId);
        owner.getVehicles().add(vehicles.findByIdAndShopId(carId, shopId).orElseThrow(Errors::badRequest));
    }

    // unlinks the car from this owner; the car and its history are kept
    public void removeOwner(Long shopId, Long customerId, Long carId, Principal principal) {
        access.requireMember(shopId, principal);
        lockCustomer(shopId, customerId).getVehicles().removeIf(vehicle -> vehicle.getId().equals(carId));
    }

    // locking stops two requests from linking or unlinking the same car at once
    private Customer lockCustomer(Long shopId, Long customerId) {
        return customers.findLockedByIdAndShopId(customerId, shopId).orElseThrow(Errors::badRequest);
    }

    private void requireUnusedVin(Long shopId, Long carId, CarDto car) {
        String vin = cleanCode(car.vin());
        if (vin.isEmpty()) return;
        vehicles.findByShopIdAndVin(shopId, vin).filter(other -> !other.getId().equals(carId)).ifPresent(other -> {
            throw Errors.conflict("Another car in this shop already has that VIN.");
        });
    }

    private void copyDetails(CarDto from, Vehicle to) {
        String plate = cleanCode(from.plate());
        String vin = cleanCode(from.vin());
        to.setModelYear(from.year());
        to.setMake(from.make().trim());
        to.setModel(from.model().trim());
        to.setTrimLevel(from.trim());
        to.setColor(from.color());
        to.setPlate(plate.isEmpty() ? null : plate);
        to.setPlateState(plate.isEmpty() ? null : from.plateState());
        to.setVin(vin.isEmpty() ? null : vin);
    }

    // plates and VINs are stored as capital letters and digits only
    private String cleanCode(String code) {
        return code == null ? "" : code.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    }
}
