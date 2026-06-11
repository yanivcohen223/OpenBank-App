package com.banking.service;

import com.banking.dto.TransferRequest;
import com.banking.exception.InsufficientFundsException;
import com.banking.exception.InvalidOtpException;
import com.banking.exception.InvalidTransferException;
import com.banking.exception.ResourceNotFoundException;
import com.banking.exception.UnauthorizedOperationException;
import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Collections;

//import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class TransactionService {

        private static final Logger log = LoggerFactory.getLogger(TransactionService.class);

        public List<Transaction> getTransactionsByCard(Long cardId) {
                return transactionRepository.findByCardIdOrderByTimestampDesc(cardId);
        }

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
        public void transfer(String senderEmail, TransferRequest request) {
                // 1. שליפת המשתמש
                User sender = userRepository.findByEmail(senderEmail)
                                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

                // --- לוגיקת אימות (OTP) מעודכנת ---
                boolean isAutoVerified = "AUTO_VERIFIED".equals(request.getOtpCode());

                // אם זה לא אישור אוטומטי, בצע את כל בדיקות ה-OTP המחמירות
                if (!isAutoVerified) {
                        log.debug("Performing standard OTP check for: {}", sender.getEmail());

                        if (sender.getOtpCode() == null || sender.getOtpExpiry() == null) {
                                throw new InvalidOtpException("No active verification session found.");
                        }

                        if (sender.getOtpExpiry().isBefore(java.time.LocalDateTime.now())) {
                                throw new InvalidOtpException("Verification code expired");
                        }

                        if (!sender.getOtpCode().equals(request.getOtpCode())) {
                                throw new InvalidOtpException("Invalid verification code");
                        }

                        // אופציונלי: איפוס הקוד לאחר שימוש מוצלח (למען האבטחה)
                        sender.setOtpCode(null);
                        userRepository.save(sender);
                } else {
                        log.debug(">>> Silent Transfer: Skipping OTP check for internal withdrawal.");
                }
                // ----------------------------------

                // 2. זיהוי חשבון שולח
                Account senderAccount;
                if (request.getSenderAccountNumber() != null && !request.getSenderAccountNumber().isEmpty()) {
                        senderAccount = accountRepository.findByAccountNumber(request.getSenderAccountNumber())
                                        .orElseThrow(() -> new ResourceNotFoundException("Sender account not found"));

                        if (!senderAccount.getUser().getId().equals(sender.getId())) {
                                throw new UnauthorizedOperationException("Unauthorized transfer source");
                        }
                } else {
                        senderAccount = accountRepository.findByUserId(sender.getId())
                                        .stream().findFirst()
                                        .orElseThrow(() -> new ResourceNotFoundException("Sender account not found"));
                }

                // 3. זיהוי חשבון מקבל (לוגיקה גמישה: מספר חשבון/מייל/טלפון)
                String identifier = request.getReceiverAccountNumber();
                Account receiverAccount = accountRepository.findByAccountNumber(identifier)
                                .or(() -> userRepository.findByEmail(identifier)
                                                .flatMap(u -> accountRepository.findByUserId(u.getId()).stream()
                                                                .findFirst()))
                                .or(() -> userRepository.findByPhoneNumber(identifier)
                                                .flatMap(u -> accountRepository.findByUserId(u.getId()).stream()
                                                                .findFirst()))
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Receiver account not found for: " + identifier));

                if (senderAccount.getAccountNumber().equals(receiverAccount.getAccountNumber())) {
                        throw new InvalidTransferException("Cannot transfer to self");
                }

                // 4. בדיקת יתרה וביצוע העברה
                if (senderAccount.getBalance().compareTo(request.getAmount()) < 0) {
                        auditLogService.log("TRANSFER_FAILED", senderEmail,
                                        "Insufficient funds for transfer to " + request.getReceiverAccountNumber());
                        throw new InsufficientFundsException();
                }

                senderAccount.setBalance(senderAccount.getBalance().subtract(request.getAmount()));
                receiverAccount.setBalance(receiverAccount.getBalance().add(request.getAmount()));

                accountRepository.save(senderAccount);
                accountRepository.save(receiverAccount);

                // 5. רישום הטרנזקציה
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

}
