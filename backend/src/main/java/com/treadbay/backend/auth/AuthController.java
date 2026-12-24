package com.treadbay.backend.auth;

import com.treadbay.backend.model.User;
import com.treadbay.backend.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record RegisterRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 72) String password,
        @NotBlank @Size(max = 120) String fullName) {}

    public record ShopResponse(Long id, String name, String joinCode) {}
    public record MeResponse(Long id, String email, String fullName,
        Long defaultShopId, List<ShopResponse> shops) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AuthController(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@Valid @RequestBody RegisterRequest request) {
        String email = request.email().toLowerCase();
        if (users.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(request.password()));
        user.setFullName(request.fullName());
        users.save(user);
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public MeResponse me(Principal principal) {
        User user = users.findByEmail(principal.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        List<ShopResponse> shops = user.getShops().stream()
            .map(s -> new ShopResponse(s.getId(), s.getName(), s.getJoinCode()))
            .toList();
        Long defaultShopId = user.getDefaultShop() == null ? null : user.getDefaultShop().getId();
        return new MeResponse(user.getId(), user.getEmail(), user.getFullName(), defaultShopId, shops);
    }
}
