package com.treadbay.backend.controller;

import com.treadbay.backend.dto.CarDto;
import com.treadbay.backend.dto.CarMatchResponse;
import com.treadbay.backend.service.CarService;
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
@RequestMapping("/api/shops/{shopId}")
public class CarController {

    private final CarService carService;

    public CarController(CarService carService) {
        this.carService = carService;
    }

    @GetMapping("/cars")
    public List<CarMatchResponse> search(@PathVariable Long shopId, @RequestParam @Size(max = 100) String q,
            Principal principal) {
        return carService.search(shopId, q, principal);
    }

    @PostMapping("/cars/{carId}")
    public void edit(@PathVariable Long shopId, @PathVariable Long carId,
            @Valid @RequestBody CarDto car, Principal principal) {
        carService.edit(shopId, carId, car, principal);
    }

    @PostMapping("/customers/{customerId}/cars")
    public CarDto add(@PathVariable Long shopId, @PathVariable Long customerId,
            @Valid @RequestBody CarDto car, Principal principal) {
        return carService.add(shopId, customerId, car, principal);
    }

    @PostMapping("/customers/{customerId}/cars/{carId}")
    public void addOwner(@PathVariable Long shopId, @PathVariable Long customerId,
            @PathVariable Long carId, Principal principal) {
        carService.addOwner(shopId, customerId, carId, principal);
    }

    @PostMapping("/customers/{customerId}/cars/{carId}/remove")
    public void removeOwner(@PathVariable Long shopId, @PathVariable Long customerId,
            @PathVariable Long carId, Principal principal) {
        carService.removeOwner(shopId, customerId, carId, principal);
    }
}
