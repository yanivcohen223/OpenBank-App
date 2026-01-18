package com.banking;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.Role;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import com.banking.service.AuthService;
import com.banking.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Random;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final AuthService authService;
    private final TransactionService transactionService;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(@SuppressWarnings("null") String... args) throws Exception {
        // 1. Initial Data Seeding (only if DB is empty)
        if (userRepository.count() == 0) {
            System.out.println("Seeding Initial Data...");

            // Create Admin
            User admin = User.builder()
                    .fullName("System Admin")
                    .email("admin@bank.com")
                    .password(passwordEncoder.encode("AdminPass123!"))
                    .roles(new HashSet<>(Collections.singletonList(Role.ADMIN)))
                    .build();
            userRepository.save(admin);
            System.out.println("Admin created: admin@bank.com");

            // Create User (gets 1000 bonus automatically via register)
            Dtos.RegisterRequest userRequest = Dtos.RegisterRequest.builder()
                    .fullName("Yaniv User")
                    .email("user@bank.com")
                    .password("UserPass123!")
                    .build();
            authService.register(userRequest);

            // Create Alice (gets 1000 bonus automatically via register)
            Dtos.RegisterRequest aliceRequest = Dtos.RegisterRequest.builder()
                    .fullName("Alice Wonderland")
                    .email("alice@bank.com")
                    .password("AlicePass123!")
                    .build();
            authService.register(aliceRequest);

            // Transaction simulation
            try {
                String aliceAccountNo = getAccountNumber("alice@bank.com");
                String userAccountNo = getAccountNumber("user@bank.com");

                // User transfers to Alice
                transactionService.transfer("user@bank.com",
                        new Dtos.TransferRequest(aliceAccountNo, new BigDecimal("100.00")));
                transactionService.transfer("user@bank.com",
                        new Dtos.TransferRequest(aliceAccountNo, new BigDecimal("50.00")));

                // Alice transfers to User
                transactionService.transfer("alice@bank.com",
                        new Dtos.TransferRequest(userAccountNo, new BigDecimal("200.00")));
                transactionService.transfer("alice@bank.com",
                        new Dtos.TransferRequest(userAccountNo, new BigDecimal("75.00")));
                transactionService.transfer("alice@bank.com",
                        new Dtos.TransferRequest(userAccountNo, new BigDecimal("25.00")));
            } catch (Exception e) {
                System.out.println(
                        "Skipping transactions setup (might already exist or accounts not ready)");
            }

            System.out.println("Initial Data Seeding Completed.");
        }

        // 2. THE MAGIC UPDATE (Update cards to specific requirements)
        updateUserCards("user@bank.com");
    }

    private void updateUserCards(String email) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            List<Account> existingAccounts = accountRepository.findByUserId(user.getId());

            // Delete existing accounts to ensure fresh start for this user or update them
            // Strategy: Clear existing and create 3 specific ones for cleanliness
            accountRepository.deleteAll(existingAccounts);

            // Card 1: Main Checking (VISA)
            createCard(user, "1200.00", AccountType.CHECKING);

            // Card 2: Savings (SAVINGS - Treated as Mastercard in frontend logic if
            // distinct)
            createCard(user, "5000.00", AccountType.SAVINGS);

            // Card 3: Business/Other (CHECKING)
            createCard(user, "150.00", AccountType.CHECKING);

            System.out.println(">>> ------------------------------------------------ <<<");
            System.out.println(">>> MAGIC UPDATE: User " + email + " now has 3 cards with distinct data <<<");
            System.out.println(">>> ------------------------------------------------ <<<");
        }
    }

    private void createCard(User user, String balance, AccountType type) {
        Account card = new Account();
        card.setUser(user);
        card.setAccountNumber(generate16DigitCardNumber());
        card.setBalance(new BigDecimal(balance));
        card.setType(type);
        card.setName(type.name() + " Account");
        // Default other fields if necessary
        accountRepository.save(card);
    }

    private String generate16DigitCardNumber() {
        Random random = new Random();
        StringBuilder sb = new StringBuilder();
        // Start with 4580 as requested
        sb.append("4580");
        for (int i = 0; i < 12; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }

    private String getAccountNumber(String email) {
        User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
        List<Account> accounts = accountRepository.findByUserId(user.getId());
        if (accounts.isEmpty())
            return null;
        return accounts.get(0).getAccountNumber();
    }
}
