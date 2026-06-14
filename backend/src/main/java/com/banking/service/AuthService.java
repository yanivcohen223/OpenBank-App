package com.banking.service;

import com.banking.dto.AuthResponse;
import com.banking.dto.LoginRequest;
import com.banking.dto.RegisterRequest;
import com.banking.model.Account;
import com.banking.model.Role;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.UserRepository;
import com.banking.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashSet;

/**
 * Registration and login flows: creates new users with a zero-balance
 * checking account, authenticates credentials, and issues JWTs.
 */
@Service
public class AuthService {

        private static final Logger log = LoggerFactory.getLogger(AuthService.class);

        private final UserRepository userRepository;
        private final AccountRepository accountRepository;
        private final PasswordEncoder passwordEncoder;
        private final JwtService jwtService;
        private final AuthenticationManager authenticationManager;
        private final AuditLogService auditLogService;

        public AuthService(UserRepository userRepository, AccountRepository accountRepository,
                        PasswordEncoder passwordEncoder, JwtService jwtService,
                        AuthenticationManager authenticationManager, AuditLogService auditLogService) {
                this.userRepository = userRepository;
                this.accountRepository = accountRepository;
                this.passwordEncoder = passwordEncoder;
                this.jwtService = jwtService;
                this.authenticationManager = authenticationManager;
                this.auditLogService = auditLogService;
        }

        @SuppressWarnings("null")
        @Transactional
        public AuthResponse register(RegisterRequest request) {
                if (userRepository.existsByEmail(request.getEmail())) {
                        throw new IllegalArgumentException("Email is already in use");
                }

                @SuppressWarnings("null")
                var user = User.builder()
                                .fullName(request.getFullName())
                                .email(request.getEmail())
                                .password(passwordEncoder.encode(request.getPassword()))
                                .phoneNumber(request.getPhoneNumber())
                                .address(request.getAddress())
                                .roles(new HashSet<>(Collections.singletonList(Role.USER)))
                                .build();

                User savedUser;
                try {
                        savedUser = userRepository.save(user);
                } catch (Exception e) {
                        log.error("Database error during user registration", e);
                        throw new RuntimeException("Database error during user registration: " + e.getMessage(), e);
                }

                // Generate Checking Account with 0.00 Balance
                String checkingAccountNumber = generateAccountNumber();
                @SuppressWarnings("null")
                var checkingAccount = Account.builder()
                                .accountNumber(checkingAccountNumber)
                                .name("Main Account")
                                .type(com.banking.model.AccountType.CHECKING)
                                .balance(BigDecimal.ZERO)
                                .currency("USD")
                                .user(savedUser)
                                .build();
                try {
                        accountRepository.save(checkingAccount);
                } catch (Exception e) {
                        log.error("Failed to create main account for user", e);
                        throw new RuntimeException("Failed to create main account for user: " + e.getMessage(), e);
                }

                // NO Card created by default for new users (Zero State)
                // Card card = Card.builder()...

                auditLogService.log("REGISTER_SUCCESS", user.getEmail(),
                                "User registered with account " + checkingAccountNumber + " and new card.");

                var token = jwtService.generateToken(user);
                return AuthResponse.builder()
                                .token(token)
                                .fullName(user.getFullName())
                                .role("USER")
                                .build();
        }

        public AuthResponse login(LoginRequest request) {
                // Determine user role (logic kept from previous implementation)
                // Note: AuthenticationManager will throw AuthenticationException
                // (BadCredentials) if invalid
                authenticationManager.authenticate(
                                new UsernamePasswordAuthenticationToken(request.getEmail(),
                                                request.getPassword()));

                @SuppressWarnings("null")
                var user = userRepository.findByEmail(request.getEmail())
                                .orElseThrow(() -> new RuntimeException("User not found")); // Should ideally be handled
                                                                                            // by auth manager

                var token = jwtService.generateToken(user);
                String role = user.getRoles().contains(Role.ADMIN) ? "ADMIN" : "USER";

                auditLogService.log("LOGIN_SUCCESS", user.getEmail(), "User logged in");

                return AuthResponse.builder()
                                .token(token)
                                .fullName(user.getFullName())
                                .role(role)
                                .build();
        }

        @SuppressWarnings("null")
        private String generateAccountNumber() {
                java.security.SecureRandom random = new java.security.SecureRandom();
                String accountNumber;
                do {
                        accountNumber = String.format("%010d", Math.abs(random.nextLong()) % 10000000000L);
                } while (accountRepository.existsByAccountNumber(accountNumber));
                return accountNumber;
        }
}
