package com.banking.controller;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.service.TransactionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final TransactionService transactionService;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(@AuthenticationPrincipal UserDetails userDetails) {
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        Account account = accountRepository.findByUserId(user.getId()).get(0);

        List<Transaction> recentTransactions = transactionRepository
                .findTop5BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(
                        account.getAccountNumber(), account.getAccountNumber());

        return ResponseEntity.ok(Map.of(
                "user", user,
                "account", account,
                "recentTransactions", recentTransactions));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<Transaction>> getAllTransactions(@AuthenticationPrincipal UserDetails userDetails) {
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        Account account = accountRepository.findByUserId(user.getId()).get(0);

        return ResponseEntity
                .ok(transactionRepository.findBySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(
                        account.getAccountNumber(), account.getAccountNumber()));
    }

    @PostMapping("/transfer")
    public ResponseEntity<?> transfer(@AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @Valid Dtos.TransferRequest request) {
        transactionService.transfer(userDetails.getUsername(), request);
        return ResponseEntity.ok("Transfer successful");
    }
}
