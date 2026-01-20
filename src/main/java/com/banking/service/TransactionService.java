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
                @SuppressWarnings("null")
                User sender = userRepository.findByEmail(senderEmail)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                Account senderAccount = accountRepository.findByUserId(sender.getId())
                                .stream().findFirst()
                                .orElseThrow(() -> new RuntimeException("Sender account not found"));

                @SuppressWarnings("null")
                Account receiverAccount = accountRepository.findByAccountNumber(request.getReceiverAccountNumber())
                                .orElseThrow(() -> new RuntimeException("Receiver account not found"));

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
                                .category("Transfer")
                                .build();

                transactionRepository.save(transaction);
                auditLogService.log("TRANSFER_SUCCESS", senderEmail,
                                "Transferred " + request.getAmount() + " to " + request.getReceiverAccountNumber());
        }

        public List<Transaction> getTransactionsByCard(Long cardId) {
                List<Transaction> transactions = transactionRepository.findByCardIdOrderByTimestampDesc(cardId);
                return transactions != null ? transactions : Collections.emptyList();
        }
}
