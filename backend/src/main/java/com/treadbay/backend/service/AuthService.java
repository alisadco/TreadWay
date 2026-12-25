package com.treadbay.backend.service;

import com.treadbay.backend.dto.MeResponse;
import com.treadbay.backend.dto.RegisterRequest;
import com.treadbay.backend.model.User;
import com.treadbay.backend.repository.UserRepository;
import java.security.Principal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AuthService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    public void register(RegisterRequest request) {
        String email = request.email().toLowerCase();
        if (users.findByEmail(email).isPresent()) {
            throw Errors.conflict("That email already has an account.");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        users.save(user);
    }

    @Transactional(readOnly = true)
    public MeResponse me(Principal principal) {
        return users.findByEmail(principal.getName()).map(MeResponse::from)
            .orElseThrow(Errors::unauthorized);
    }
}
