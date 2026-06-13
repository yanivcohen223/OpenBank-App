package com.banking.controller;

import com.banking.model.Transaction;
import com.banking.dto.CreateAccountRequest;
import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.security.SecureRandom;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * REST endpoints for managing the authenticated user's bank accounts:
 * listing, opening (including linking an existing account and funding an
 * initial deposit from the main checking account), and closing.
 */
@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private static final Logger logger = LoggerFactory.getLogger(AccountController.class);
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;
    private final com.banking.service.AccountService accountService;
    private final TransactionRepository transactionRepository;

    public AccountController(AccountRepository accountRepository, UserRepository userRepository,
            com.banking.service.AccountService accountService, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.accountService = accountService;
        this.transactionRepository = transactionRepository;
    }

    @GetMapping
    @SuppressWarnings("null")
    public List<Account> getAccounts(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return accountService.getAccountsByUser(user);
    }

    @PostMapping
    @Transactional
    @SuppressWarnings("null")
    public ResponseEntity<?> createAccount(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid CreateAccountRequest request) {
        try {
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

            BigDecimal initialBalance = request.getInitialBalance() != null ? request.getInitialBalance()
                    : BigDecimal.ZERO;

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

            // Initial Account Object
            Account account = Account.builder()
                    .user(user)
                    .name(request.getName())
                    .type(type)
                    .accountNumber(accountNumber)
                    .balance(BigDecimal.ZERO) // Start with zero, add funds if needed
                    .currency(currency)
                    .isFrozen(false)
                    .targetDate(request.getTargetDate())
                    .goalAmount(request.getGoalAmount())
                    .build();

            // REAL FUND TRANSFER LOGIC for Initial Deposit
            if (initialBalance.compareTo(BigDecimal.ZERO) > 0) {
                // 1. Find Primary Checking
                Account checkingAccount = accountRepository.findByUserId(user.getId()).stream()
                        .filter(a -> a.getType() == AccountType.CHECKING)
                        .findFirst()
                        .orElseThrow(() -> new RuntimeException("No Checking Account found to fund initial deposit."));

                // 2. Validate Funds
                if (checkingAccount.getBalance().compareTo(initialBalance) < 0) {
                    return ResponseEntity.badRequest()
                            .body("Insufficient funds in Main Checking Account for initial deposit.");
                }

                // 3. Deduct from Checking
                checkingAccount.setBalance(checkingAccount.getBalance().subtract(initialBalance));
                accountRepository.save(checkingAccount);

                // 4. Set Balance on New Account
                account.setBalance(initialBalance);

                // 5. Record Transaction
                Transaction transaction = new Transaction();
                transaction.setSenderAccountNumber(checkingAccount.getAccountNumber());
                transaction.setReceiverAccountNumber(account.getAccountNumber());
                transaction.setAmount(initialBalance);
                transaction.setTimestamp(LocalDateTime.now());
                transaction.setType(Transaction.TransactionType.TRANSFER);
                transaction.setCategory("Initial Deposit");
                transactionRepository.save(transaction);
            }

            Account savedAccount = accountRepository.save(account);
            return ResponseEntity.ok(savedAccount);

        } catch (Exception e) {
            logger.error("Failed to create account: {}", e.getMessage(), e);
            return ResponseEntity.status(500).body("Internal Server Error: " + e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    @SuppressWarnings("null")
    public ResponseEntity<?> closeAccount(@AuthenticationPrincipal UserDetails userDetails, @PathVariable Long id) {
        try {
            User user = userRepository.findByEmail(userDetails.getUsername())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            String message = accountService.deleteAccount(id, user);
            return ResponseEntity.ok(message);

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Generates a random 10-digit account number, retrying until it doesn't collide with an existing one.
    private String generateAccountNumber() {
        SecureRandom random = new SecureRandom();
        String number;
        do {
            number = String.format("%010d", random.nextLong(10000000000L)); // 10 digits
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
