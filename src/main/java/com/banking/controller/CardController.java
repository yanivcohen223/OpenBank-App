package com.banking.controller;

import com.banking.model.Account;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cards")
public class CardController {

    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public List<CardDTO> getMyCards() {
        // 1. Get current logged-in user from Security Context (JWT)
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new RuntimeException("User not authenticated");
        }
        String email = auth.getName();

        // 2. Find User entity
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 3. Fetch Accounts for this user
        @SuppressWarnings("null")
        List<Account> accounts = accountRepository.findByUser(user);

        // 4. Map to DTO
        return accounts.stream().map(account -> new CardDTO(
                account.getId(),
                account.getAccountNumber(), // Card Number
                user.getFullName(), // Card Holder Name
                "12/29", // Mock Expiry for now
                account.getBalance(), // Real Balance
                20000.00, // Mock Limit for now
                account.getType().toString(), // Card Type (VISA/PLATINUM) - Converted to String
                false // Status - Logic for frozen not in Account, assuming false or need mapping
        )).collect(Collectors.toList());
    }

    // DTO Record
    public record CardDTO(
            Long id,
            String cardNumber,
            String cardHolder,
            String expiryDate,
            BigDecimal balance,
            double limit,
            String type,
            boolean isFrozen) {
    }
}
