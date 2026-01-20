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
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*")
public class PayeeController {

    @Autowired
    private PayeeRepository payeeRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Payee>> getPayees() {
        System.out.println("GET /api/payees called");
        User user = getCurrentUser();
        if (user == null)
            return ResponseEntity.badRequest().build();
        return ResponseEntity.ok(payeeRepository.findByUserId(user.getId()));
    }

    @PostMapping
    public ResponseEntity<Payee> addPayee(@RequestBody Payee payee) {
        System.out.println("POST /api/payees called with payload: " + payee); // Debug logging
        User user = getCurrentUser();
        if (user == null) {
            System.out.println("User not found or authenticated");
            return ResponseEntity.badRequest().build();
        }

        payee.setUser(user);
        Payee saved = payeeRepository.save(payee);
        System.out.println("Payee saved: " + saved.getId());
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
