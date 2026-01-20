package com.banking.controller;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Random;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private static final Logger logger = LoggerFactory.getLogger(AccountController.class);
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    public AccountController(AccountRepository accountRepository, UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    @SuppressWarnings("null")
    public List<Account> getAccounts(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Account> accounts = accountRepository.findByUserId(user.getId());

        // Safety: If no accounts exist (legacy user or error), create Main Account
        if (accounts.isEmpty()) {
            String accNum = generateAccountNumber();
            Account mainAccount = Account.builder()
                    .user(user)
                    .name("Main Account")
                    .type(AccountType.CHECKING)
                    .accountNumber(accNum)
                    .balance(BigDecimal.ZERO)
                    .isFrozen(false)
                    .build();
            return List.of(accountRepository.save(mainAccount));
        }

        return accounts;
    }

    @PostMapping
    @SuppressWarnings("null")
    public ResponseEntity<?> createAccount(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid Dtos.CreateAccountRequest request) {
        try {
            @SuppressWarnings("null")
            User user = userRepository.findByEmail(userDetails.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            AccountType type = AccountType.CHECKING;
            if (request.getType() != null) {
                String inputType = request.getType().trim().toUpperCase();
                // Robust Mapping
                if (inputType.contains("INVESTMENT")) {
                    type = AccountType.INVESTMENT;
                } else if (inputType.contains("SAVINGS")) {
                    type = AccountType.SAVINGS;
                } else if (inputType.contains("BUSINESS")) {
                    type = AccountType.BUSINESS;
                } else if (inputType.contains("FOREIGN") || inputType.contains("CURRENCY")) {
                    type = AccountType.FOREIGN_CURRENCY;
                } else if (inputType.contains("SHARED")) {
                    type = AccountType.SHARED;
                } else {
                    try {
                        type = AccountType.valueOf(inputType.replace(" ", "_"));
                    } catch (IllegalArgumentException e) {
                        logger.error("Invalid Account Type: {}", request.getType());
                        return ResponseEntity.badRequest().body("Invalid Account Type: " + request.getType());
                    }
                }
            }

            String accountNumber;
            // Linking Logic
            if (request.getExternalAccountId() != null && !request.getExternalAccountId().isBlank()) {
                // Verify it exists in OUR system
                if (!accountRepository.existsByAccountNumber(request.getExternalAccountId())) {
                    return ResponseEntity.badRequest().body("Account ID not found in our system.");
                }
                accountNumber = request.getExternalAccountId();

                // Verify not already owned by user
                boolean alreadyOwns = accountRepository.findByUserId(user.getId()).stream()
                        .anyMatch(a -> a.getAccountNumber().equals(accountNumber));
                if (alreadyOwns) {
                    return ResponseEntity.badRequest().body("You already have this account linked.");
                }
            } else {
                // New Internal Account
                accountNumber = generateAccountNumber();
            }

            // Determine Currency
            String currency = "USD"; // Default base
            if (request.getCurrency() != null && !request.getCurrency().isBlank()) {
                currency = request.getCurrency();
            }

            BigDecimal balance = request.getInitialBalance() != null ? request.getInitialBalance() : BigDecimal.ZERO;

            // --- enforce limits ---
            long currentCount;
            if (type == AccountType.FOREIGN_CURRENCY) {
                currentCount = accountRepository.countByUserAndTypeAndCurrency(user, type, currency);
                if (currentCount >= 1) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.BAD_REQUEST,
                            "You have reached the maximum limit for " + currency + " accounts.");
                }
            } else {
                currentCount = accountRepository.countByUserAndType(user, type);
                int limit = 100; // Default (shouldn't happen for constrained types)
                String typeName = type.name();

                switch (type) {
                    case INVESTMENT:
                        limit = 1;
                        typeName = "Investment";
                        break;
                    case SHARED:
                        limit = 1;
                        typeName = "Shared";
                        break;
                    case BUSINESS:
                        limit = 3;
                        typeName = "Business";
                        break;
                    case SAVINGS:
                        limit = 4;
                        typeName = "Savings";
                        break;
                    default:
                        break;
                }

                if (type != AccountType.CHECKING && currentCount >= limit) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.BAD_REQUEST,
                            "You have reached the maximum limit of " + limit + " for " + typeName + " accounts.");
                }
            }
            // ----------------------

            Account account = Account.builder()
                    .user(user)
                    .name(request.getName())
                    .type(type)
                    .accountNumber(accountNumber)
                    .balance(balance)
                    .currency(currency)
                    .isFrozen(false)
                    .build();

            Account savedAccount = accountRepository.save(account);
            return ResponseEntity.ok(savedAccount);

        } catch (Exception e) {
            e.printStackTrace();
            logger.error("Failed to create account: " + e.getMessage(), e);
            return ResponseEntity.status(500).body("Internal Server Error: " + e.getMessage());
        }
    }

    // Prevent deleting the MAIN account (first one or specific type?)
    // For now, let's say one cannot delete their last remaining account.
    @DeleteMapping("/{id}")
    @SuppressWarnings("null")
    public ResponseEntity<?> closeAccount(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long id) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (!account.getUser().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Unauthorized");
        }

        // Protection: Don't delete if it's the only account
        if (accountRepository.findByUserId(user.getId()).size() <= 1) {
            return ResponseEntity.badRequest().body("Cannot close your only remaining account.");
        }

        // Protection: Don't delete if balance > 0
        if (account.getBalance().compareTo(BigDecimal.ZERO) > 0) {
            return ResponseEntity.badRequest()
                    .body("Cannot close account with positive balance. Please transfer funds first.");
        }

        accountRepository.delete(account);
        return ResponseEntity.ok("Account closed successfully");
    }

    private String generateAccountNumber() {
        Random random = new Random();
        String number;
        do {
            number = String.format("%010d", random.nextLong(10000000000L)); // 10 digits
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
