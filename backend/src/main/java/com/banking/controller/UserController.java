package com.banking.controller;

import com.banking.dto.TransferRequest;
import com.banking.dto.UpdateProfileRequest;
import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.service.TransactionService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * User-centric REST endpoints: dashboard aggregation (primary account,
 * recent activity), full transaction history across all accounts,
 * transfers, and profile updates.
 */
@RestController
@RequestMapping("/api/user")
public class UserController {

    private static final Logger log = LoggerFactory.getLogger(UserController.class);

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final TransactionService transactionService;

    public UserController(UserRepository userRepository, AccountRepository accountRepository,
            TransactionRepository transactionRepository, TransactionService transactionService) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.transactionService = transactionService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(@AuthenticationPrincipal UserDetails userDetails) {
        try {
            @SuppressWarnings("null")
            User user = userRepository.findByEmail(userDetails.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            List<Account> accounts = accountRepository.findByUserId(user.getId());

            if (accounts.isEmpty()) {
                return ResponseEntity.badRequest().body("No accounts found. Please create an account first.");
            }

            // Robust Selection: Validates explicitly against Enums
            // Priority: CHECKING -> SAVINGS -> Any
            Account account = accounts.stream()
                    .filter(a -> a.getType() == com.banking.model.AccountType.CHECKING)
                    .findFirst()
                    .or(() -> accounts.stream().filter(a -> a.getType() == com.banking.model.AccountType.SAVINGS)
                            .findFirst())
                    .orElse(accounts.get(0));

            List<Transaction> recentTransactions = transactionRepository
                    .findTop5BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(
                            account.getAccountNumber(), account.getAccountNumber());

            return ResponseEntity.ok(Map.of(
                    "user", user,
                    "account", account,
                    "recentTransactions", recentTransactions));
        } catch (Exception e) {
            log.error("Failed to load dashboard", e);
            return ResponseEntity.status(500).body("Dashboard Error: " + e.getMessage());
        }
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Transaction>> getAllTransactions(@AuthenticationPrincipal UserDetails userDetails) {
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        List<Account> accounts = accountRepository.findByUserId(user.getId());

        if (accounts.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Collect all account numbers
        List<String> accountNumbers = accounts.stream().map(Account::getAccountNumber).toList();

        // Fetch transactions where ANY of the user's accounts is sender OR receiver
        return ResponseEntity.ok(
                transactionRepository.findBySenderAccountNumberInOrReceiverAccountNumberInOrderByTimestampDesc(
                        accountNumbers, accountNumbers));
    }

    @PostMapping("/transfer")
    public ResponseEntity<?> transfer(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid TransferRequest request) {
        transactionService.transfer(userDetails.getUsername(), request);
        return ResponseEntity.ok("Transfer successful");
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UpdateProfileRequest request) {
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();

        if (request.getPhoneNumber() != null)
            user.setPhoneNumber(request.getPhoneNumber());
        if (request.getAddress() != null)
            user.setAddress(request.getAddress());

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }
}
