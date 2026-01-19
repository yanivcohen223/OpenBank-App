package com.banking;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.Card;
import com.banking.model.CardType;
import com.banking.model.Role;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.CardRepository;
import com.banking.repository.UserRepository;
import com.banking.service.AuthService;
import com.banking.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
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
    private final CardRepository cardRepository;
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

            // Create User (gets default 0.00 setup via register)
            Dtos.RegisterRequest userRequest = Dtos.RegisterRequest.builder()
                    .fullName("Yaniv User")
                    .email("user@bank.com")
                    .password("UserPass123!")
                    .build();
            authService.register(userRequest);

            // Create Alice (gets default 0.00 setup via register)
            Dtos.RegisterRequest aliceRequest = Dtos.RegisterRequest.builder()
                    .fullName("Alice Wonderland")
                    .email("alice@bank.com")
                    .password("AlicePass123!")
                    .build();
            authService.register(aliceRequest);

            // 2. THE MAGIC UPDATE (Ensure demo user has cool data)
            updateUserCards("user@bank.com");

            System.out.println("Initial Data Seeding Completed.");
        }
    }

    private void updateUserCards(String email) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            List<Account> accounts = accountRepository.findByUserId(user.getId());
            if (accounts.isEmpty())
                return;

            Account mainAccount = accounts.get(0);

            // 1. Update Main Account Balance
            mainAccount.setBalance(new BigDecimal("12450.00"));
            accountRepository.save(mainAccount);

            // 2. Clear existing cards (created by Register logic) and create specific demo
            // cards
            List<Card> existingCards = cardRepository.findByAccount_User_Id(user.getId());
            cardRepository.deleteAll(existingCards);

            // Card 1: Main Visa
            createCard(mainAccount, "4584123456789012", "12/28", new BigDecimal("20000.00"), CardType.VISA_INFINITE);

            // Card 2: Secondary Mastercard (linked to same account for demo purposes, or
            // create new account?)
            // For simplicity, link to same account but conceptually it's a different card
            createCard(mainAccount, "5100123456789012", "09/27", new BigDecimal("5000.00"), CardType.MASTERCARD);

            System.out.println(">>> ------------------------------------------------ <<<");
            System.out.println(">>> MAGIC UPDATE: User " + email + " now has demo cards <<<");
            System.out.println(">>> ------------------------------------------------ <<<");
        }
    }

    private void createCard(Account account, String number, String expiry, BigDecimal limit, CardType type) {
        Card card = Card.builder()
                .account(account)
                .cardNumber(number)
                .cvv("123")
                .expiryDate(LocalDate.now().plusYears(3)) // approximate
                .pin("1234")
                .isFrozen(false)
                .spendingLimit(limit)
                .type(type)
                .build();
        cardRepository.save(card);
    }

    private String getAccountNumber(String email) {
        User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
        List<Account> accounts = accountRepository.findByUserId(user.getId());
        if (accounts.isEmpty())
            return null;
        return accounts.get(0).getAccountNumber();
    }
}