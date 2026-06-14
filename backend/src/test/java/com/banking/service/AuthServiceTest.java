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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private AuthService authService;

    private RegisterRequest registerRequest() {
        return RegisterRequest.builder()
                .fullName("Test User")
                .email("test@bank.com")
                .password("Secret123!")
                .phoneNumber("0501234567")
                .address("1 Test St")
                .build();
    }

    @Test
    void register_WithExistingEmail_Throws() {
        when(userRepository.existsByEmail("test@bank.com")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> authService.register(registerRequest()));

        assertEquals("Email is already in use", ex.getMessage());
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_EncodesPasswordAndCreatesZeroBalanceAccount() {
        when(userRepository.existsByEmail("test@bank.com")).thenReturn(false);
        when(passwordEncoder.encode("Secret123!")).thenReturn("ENCODED");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(accountRepository.existsByAccountNumber(any())).thenReturn(false);
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token");

        AuthResponse response = authService.register(registerRequest());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("ENCODED", userCaptor.getValue().getPassword());
        assertTrue(userCaptor.getValue().getRoles().contains(Role.USER));

        ArgumentCaptor<Account> accountCaptor = ArgumentCaptor.forClass(Account.class);
        verify(accountRepository).save(accountCaptor.capture());
        Account created = accountCaptor.getValue();
        assertEquals(BigDecimal.ZERO, created.getBalance());
        assertEquals(10, created.getAccountNumber().length());

        assertEquals("jwt-token", response.getToken());
        assertEquals("USER", response.getRole());
        verify(auditLogService).log(eq("REGISTER_SUCCESS"), eq("test@bank.com"), any());
    }

    @Test
    void login_WithValidCredentials_ReturnsTokenAndRole() {
        User user = new User();
        user.setEmail("admin@bank.com");
        user.setFullName("Admin");
        user.setRoles(new HashSet<>(Set.of(Role.ADMIN, Role.USER)));

        when(userRepository.findByEmail("admin@bank.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("jwt-token");

        AuthResponse response = authService.login(LoginRequest.builder()
                .email("admin@bank.com")
                .password("pw")
                .build());

        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        assertEquals("jwt-token", response.getToken());
        assertEquals("ADMIN", response.getRole());
        verify(auditLogService).log(eq("LOGIN_SUCCESS"), eq("admin@bank.com"), any());
    }

    @Test
    void login_WithBadCredentials_Propagates() {
        when(authenticationManager.authenticate(any()))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class,
                () -> authService.login(LoginRequest.builder()
                        .email("test@bank.com")
                        .password("wrong")
                        .build()));

        verify(jwtService, never()).generateToken(any(User.class));
        verify(auditLogService, never()).log(any(), any(), any());
    }
}
