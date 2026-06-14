package com.banking;

import com.banking.dto.RegisterRequest;
import com.banking.model.Account;
import com.banking.model.Role;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashSet;

/**
 * Startup seeder: backfills missing card fields, then (on an empty database)
 * creates the demo admin and users with their accounts.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    // Demo convenience default; override with ADMIN_SEED_PASSWORD in .env
    @Value("${ADMIN_SEED_PASSWORD:AdminPass123!}")
    private String adminSeedPassword;

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final com.banking.repository.CardRepository cardRepository;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, AccountRepository accountRepository,
            TransactionRepository transactionRepository, com.banking.repository.CardRepository cardRepository,
            AuthService authService, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.cardRepository = cardRepository;
        this.authService = authService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @SuppressWarnings("null")
    public void run(String... args) throws Exception {
        // 0. Data Cleanup (Fix NULL columns for constraints)
        cardRepository.findAll().forEach(card -> {
            boolean updated = false;
            if (card.getStatus() == null) {
                card.setStatus(com.banking.model.CardStatus.ACTIVE);
                updated = true;
            }
            if (card.getMonthlySpending() == null) {
                card.setMonthlySpending(BigDecimal.ZERO);
                updated = true;
            }
            if (updated) {
                cardRepository.save(card);
            }
        });

        // 1. Initial Data Seeding (only if DB is empty)
        if (userRepository.count() == 0) {
            log.info("Seeding Initial Data...");

            // Create Admin
            User admin = User.builder()
                    .fullName("System Admin")
                    .email("admin@bank.com")
                    .password(passwordEncoder.encode(adminSeedPassword))
                    .roles(new HashSet<>(Collections.singletonList(Role.ADMIN)))
                    .build();
            userRepository.save(admin);
            log.info("Admin created: admin@bank.com");

            // Create User (gets default 0.00 setup via register)
            if (!userRepository.existsByEmail("user@bank.com")) {
                RegisterRequest userRequest = RegisterRequest.builder()
                        .fullName("Yaniv User")
                        .email("user@bank.com")
                        .password("UserPass123!")
                        .phoneNumber("555-0101")
                        .address("123 Main St, Tech City")
                        .build();
                authService.register(userRequest);
            }

            // Create Alice (gets default 0.00 setup via register)
            if (!userRepository.existsByEmail("alice@bank.com")) {
                RegisterRequest aliceRequest = RegisterRequest.builder()
                        .fullName("Alice Wonderland")
                        .email("alice@bank.com")
                        .password("AlicePass123!")
                        .phoneNumber("555-0102")
                        .address("456 Rabbit Hole Ln, Wonderland")
                        .build();
                authService.register(aliceRequest);
            }

            // Removed outdated card update logic to ensure clean state
            // updateUserCards("user@bank.com");

            // Seed Investment Account for user@bank.com
            User user = userRepository.findByEmail("user@bank.com").orElse(null);
            if (user != null) {
                if (accountRepository.findByUserId(user.getId()).stream()
                        .noneMatch(a -> "INVESTMENT".equals(a.getType().name()))) {
                    Account investmentAccount = Account.builder()
                            .accountNumber("INV-" + System.currentTimeMillis())
                            .name("Investment Portfolio")
                            .type(com.banking.model.AccountType.INVESTMENT)
                            .balance(new BigDecimal("5000.00"))
                            .user(user)
                            .isFrozen(false)
                            .currency("USD")
                            .build();
                    accountRepository.save(investmentAccount);
                    log.info("Seeded Investment Account for user@bank.com");
                }
            }

            log.info("Initial Data Seeding Completed.");
        }
    }

    private void seedTransactions(Account account) {
        if (transactionRepository.count() > 0)
            return;

        createTransaction(account, "AMAZON RETAIL", new BigDecimal("120.50"), "Shopping",
                com.banking.model.Transaction.TransactionType.TRANSFER);
        createTransaction(account, "UBER TRIP", new BigDecimal("45.20"), "Transport",
                com.banking.model.Transaction.TransactionType.TRANSFER);
        createTransaction(account, "WHOLE FOODS", new BigDecimal("342.10"), "Food",
                com.banking.model.Transaction.TransactionType.TRANSFER);
        createTransaction(account, "NETFLIX", new BigDecimal("15.99"), "Entertainment",
                com.banking.model.Transaction.TransactionType.TRANSFER);
        createTransaction(account, "SALARY DEPOSIT", new BigDecimal("5000.00"), "Salary",
                com.banking.model.Transaction.TransactionType.DEPOSIT);
        createTransaction(account, "STARBUCKS", new BigDecimal("12.50"), "Food",
                com.banking.model.Transaction.TransactionType.TRANSFER);
    }

    private void createTransaction(Account account, String description, BigDecimal amount, String category,
            com.banking.model.Transaction.TransactionType type) {
        String sender = type == com.banking.model.Transaction.TransactionType.TRANSFER ? account.getAccountNumber()
                : "EXTERNAL";
        String receiver = type == com.banking.model.Transaction.TransactionType.TRANSFER ? description
                : account.getAccountNumber();

        com.banking.model.Transaction tx = com.banking.model.Transaction.builder()
                .senderAccountNumber(sender)
                .receiverAccountNumber(receiver)
                .amount(amount)
                .category(category)
                .timestamp(java.time.LocalDateTime.now().minusDays(new java.util.Random().nextInt(30)))
                .type(type)
                .build();

        transactionRepository.save(tx);
    }
}