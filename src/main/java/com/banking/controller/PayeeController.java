package com.banking.controller;

import com.banking.model.Payee;
import com.banking.model.User;
import com.banking.repository.PayeeRepository;
import com.banking.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payees")
public class PayeeController {

    @Autowired
    private PayeeRepository payeeRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Payee>> getPayees() {
        User user = getCurrentUser();
        if (user == null)
            return ResponseEntity.badRequest().build();
        return ResponseEntity.ok(payeeRepository.findByUserId(user.getId()));
    }

    @PostMapping
    public ResponseEntity<Payee> addPayee(@RequestBody Payee payee) {
        User user = getCurrentUser();
        if (user == null)
            return ResponseEntity.badRequest().build();

        payee.setUser(user);
        Payee saved = payeeRepository.save(payee);
        return ResponseEntity.ok(saved);
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated())
            return null;
        String email = auth.getName();
        if (email == null)
            return null;
        return userRepository.findByEmail(email).orElse(null);
    }
}
