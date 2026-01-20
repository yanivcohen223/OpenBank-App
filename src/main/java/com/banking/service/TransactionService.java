package com.banking.service;

import com.banking.dto.Dtos;
import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Collections;

//import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class TransactionService {

        private final AccountRepository accountRepository;
        private final TransactionRepository transactionRepository;
        private final UserRepository userRepository;
        private final AuditLogService auditLogService;

        public TransactionService(AccountRepository accountRepository, TransactionRepository transactionRepository,
                        UserRepository userRepository, AuditLogService auditLogService) {
                this.accountRepository = accountRepository;
                this.transactionRepository = transactionRepository;
                this.userRepository = userRepository;
                this.auditLogService = auditLogService;
        }

        @SuppressWarnings("null")
        @Transactional
        public void transfer(String senderEmail, Dtos.TransferRequest request) {
                Account senderAccount;
                // שליפת המשתמש
                User sender = userRepository.findByEmail(senderEmail)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                System.out.println("Checking expiry for user: " + sender.getEmail());
                if (sender.getOtpExpiry().isBefore(java.time.LocalDateTime.now())) {
                        throw new RuntimeException("Verification code expired");
                }
                // 1. שליפת הקוד והתוקף למשתנים מקומיים
                String storedCode = sender.getOtpCode();
                java.time.LocalDateTime expiryTime = sender.getOtpExpiry();

                // 2. בדיקה אם קיימת סשן אימות
                if (storedCode == null || expiryTime == null) {
                        throw new RuntimeException("No active verification session found.");
                }

                // 3. בדיקת תוקף זמן
                if (expiryTime.isBefore(java.time.LocalDateTime.now())) {
                        throw new RuntimeException("Verification code expired");
                }

                // 4. בדיקת התאמת הקוד
                if (!storedCode.equals(request.getOtpCode())) {
                        throw new RuntimeException("Invalid verification code");
                }
                if (request.getSenderAccountNumber() != null && !request.getSenderAccountNumber().isEmpty()) {
                        senderAccount = accountRepository.findByAccountNumber(request.getSenderAccountNumber())
                                        .orElseThrow(() -> new RuntimeException("Sender account not found"));

                        // Security Check: Ensure account belongs to user
                        if (!senderAccount.getUser().getId().equals(sender.getId())) {
                                throw new RuntimeException("Unauthorized transfer source");
                        }
                } else {
                        senderAccount = accountRepository.findByUserId(sender.getId())
                                        .stream().findFirst()
                                        .orElseThrow(() -> new RuntimeException("Sender account not found"));
                }

                @SuppressWarnings("null")
                String identifier = request.getReceiverAccountNumber();
                Account receiverAccount = accountRepository.findByAccountNumber(identifier)
                                .or(() -> {
                                        // אם לא נמצא לפי מספר חשבון, ננסה למצוא משתמש לפי אימייל
                                        return userRepository.findByEmail(identifier)
                                                        .flatMap(u -> accountRepository.findByUserId(u.getId()).stream()
                                                                        .findFirst());
                                })
                                .or(() -> {
                                        // אם עדיין לא נמצא, ננסה לפי טלפון (עבור P2P)
                                        return userRepository.findByPhoneNumber(identifier)
                                                        .flatMap(u -> accountRepository.findByUserId(u.getId()).stream()
                                                                        .findFirst());
                                })
                                .orElseThrow(() -> new RuntimeException(
                                                "Receiver account not found for: " + identifier));
                if (senderAccount.getAccountNumber().equals(receiverAccount.getAccountNumber())) {
                        throw new RuntimeException("Cannot transfer to self");
                }

                if (senderAccount.getBalance().compareTo(request.getAmount()) < 0) {
                        auditLogService.log("TRANSFER_FAILED", senderEmail,
                                        "Insufficient funds for transfer to " + request.getReceiverAccountNumber());
                        throw new RuntimeException("Insufficient funds");
                }

                // Perform Transfer
                senderAccount.setBalance(senderAccount.getBalance().subtract(request.getAmount()));
                receiverAccount.setBalance(receiverAccount.getBalance().add(request.getAmount()));

                accountRepository.save(senderAccount);
                accountRepository.save(receiverAccount);

                // Record Transaction
                @SuppressWarnings("null")
                Transaction transaction = Transaction.builder()
                                .senderAccountNumber(senderAccount.getAccountNumber())
                                .receiverAccountNumber(receiverAccount.getAccountNumber())
                                .amount(request.getAmount())
                                .timestamp(LocalDateTime.now())
                                .type(Transaction.TransactionType.TRANSFER)
                                .category(request.getNote() != null && !request.getNote().isEmpty() ? request.getNote()
                                                : "Transfer")
                                .build();

                transactionRepository.save(transaction);
                auditLogService.log("TRANSFER_SUCCESS", senderEmail,
                                "Transferred " + request.getAmount() + " to " + request.getReceiverAccountNumber());
        }

        public List<Transaction> getTransactionsByCard(Long cardId) {
                List<Transaction> transactions = transactionRepository.findByCardIdOrderByTimestampDesc(cardId);
                return transactions != null ? transactions : Collections.emptyList();
        }

        @SuppressWarnings("null")
        public List<Transaction> getRecentTransactions(String email) {
                User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
                // Safely handle case where user has no accounts yet
                var accountOpt = accountRepository.findByUserId(user.getId()).stream().findFirst();

                if (accountOpt.isEmpty()) {
                        return Collections.emptyList();
                }

                Account account = accountOpt.get();

                return transactionRepository.findTop10BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(
                                account.getAccountNumber(), account.getAccountNumber());
        }
}
