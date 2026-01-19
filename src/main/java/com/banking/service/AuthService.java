package com.banking.service;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.Card;
import com.banking.model.CardType;
import com.banking.model.Role;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashSet;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class AuthService {

        private final UserRepository userRepository;
        private final AccountRepository accountRepository;
        private final com.banking.repository.CardRepository cardRepository;
        private final PasswordEncoder passwordEncoder;
        private final JwtService jwtService;
        private final AuthenticationManager authenticationManager;
        private final AuditLogService auditLogService;

        @SuppressWarnings("null")
        @Transactional
        public Dtos.AuthResponse register(Dtos.RegisterRequest request) {
                if (userRepository.existsByEmail(request.getEmail())) {
                        throw new RuntimeException("Email already overlaps");
                }

                @SuppressWarnings("null")
                var user = User.builder()
                                .fullName(request.getFullName())
                                .email(request.getEmail())
                                .password(passwordEncoder.encode(request.getPassword()))
                                .roles(new HashSet<>(Collections.singletonList(Role.USER)))
                                .build();

                var savedUser = userRepository.save(user);

                // Generate Checking Account with 0.00 Balance
                String checkingAccountNumber = generateAccountNumber();
                @SuppressWarnings("null")
                var checkingAccount = Account.builder()
                                .accountNumber(checkingAccountNumber)
                                .name("Main Account")
                                .type(com.banking.model.AccountType.CHECKING)
                                .balance(BigDecimal.ZERO)
                                .user(savedUser)
                                .build();
                accountRepository.save(checkingAccount);

                // Create One Credit Card linked to the account
                Card card = Card.builder()
                                .cardNumber(generate16DigitCardNumber())
                                .cvv(generateCVV())
                                .expiryDate(java.time.LocalDate.now().plusYears(5))
                                .pin("1234") // Default PIN
                                .isFrozen(false)
                                .spendingLimit(new BigDecimal("5000.00"))
                                .type(CardType.VISA)
                                .account(checkingAccount)
                                .build();
                cardRepository.save(card);

                auditLogService.log("REGISTER_SUCCESS", user.getEmail(),
                                "User registered with account " + checkingAccountNumber + " and new card.");

                var token = jwtService.generateToken(user);
                return Dtos.AuthResponse.builder()
                                .token(token)
                                .fullName(user.getFullName())
                                .role("USER")
                                .build();
        }

        public Dtos.AuthResponse login(Dtos.LoginRequest request) {
                authenticationManager.authenticate(
                                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

                @SuppressWarnings("null")
                var user = userRepository.findByEmail(request.getEmail())
                                .orElseThrow();

                var token = jwtService.generateToken(user);
                String role = user.getRoles().contains(Role.ADMIN) ? "ADMIN" : "USER";

                auditLogService.log("LOGIN_SUCCESS", user.getEmail(), "User logged in");

                return Dtos.AuthResponse.builder()
                                .token(token)
                                .fullName(user.getFullName())
                                .role(role)
                                .build();
        }

        private String generate16DigitCardNumber() {
                Random random = new Random();
                StringBuilder sb = new StringBuilder();
                // Start with 4 is common for Visa
                sb.append("4");
                for (int i = 0; i < 15; i++) {
                        sb.append(random.nextInt(10));
                }
                return sb.toString();
        }

        private String generateCVV() {
                Random random = new Random();
                return String.format("%03d", random.nextInt(1000));
        }

        @SuppressWarnings("null")
        private String generateAccountNumber() {
                Random random = new Random();
                String accountNumber;
                do {
                        accountNumber = String.format("%010d", Math.abs(random.nextLong()) % 10000000000L);
                } while (accountRepository.existsByAccountNumber(accountNumber));
                return accountNumber;
        }
}
