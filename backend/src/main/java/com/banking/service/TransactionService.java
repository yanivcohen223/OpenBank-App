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
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import java.time.LocalDateTime;

/**
 * Money-movement logic: transfers between accounts with server-side OTP
 * policy (external transfers require a verified code, transfers between a
 * user's own accounts don't) and pessimistic row locks to prevent lost
 * updates under concurrent transfers.
 */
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
        private final EntityManager entityManager;

        public TransactionService(AccountRepository accountRepository, TransactionRepository transactionRepository,
                        UserRepository userRepository, AuditLogService auditLogService, EntityManager entityManager) {
                this.accountRepository = accountRepository;
                this.transactionRepository = transactionRepository;
                this.userRepository = userRepository;
                this.auditLogService = auditLogService;
                this.entityManager = entityManager;
        }

        @Transactional
        public void transfer(String senderEmail, TransferRequest request) {
                User sender = userRepository.findByEmail(senderEmail)
                                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

                // 1. Resolve the sender account and verify ownership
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

                // 2. Resolve the receiver (flexible: account number / email / phone)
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

                // 3. OTP policy is decided SERVER-side: moving money between two
                // accounts of the same user needs no OTP; anything leaving the
                // user's accounts always does. The client cannot opt out.
                boolean internalTransfer = receiverAccount.getUser().getId().equals(sender.getId());
                if (!internalTransfer) {
                        validateOtp(sender, request.getOtpCode());
                } else {
                        log.debug("Internal transfer between accounts of {} - OTP not required", senderEmail);
                }

                // 4. Lock both rows with SELECT ... FOR UPDATE and re-read their
                // state, so two concurrent transfers can't both act on the same
                // stale balance (lost update). refresh() is used instead of a
                // locked finder because Hibernate would return the already-loaded
                // entity from the persistence context - locked but still stale.
                // Locks are always taken in account-number order to avoid a
                // deadlock when A->B and B->A run at the same time.
                Account first = senderAccount.getAccountNumber()
                                .compareTo(receiverAccount.getAccountNumber()) < 0 ? senderAccount : receiverAccount;
                Account second = first == senderAccount ? receiverAccount : senderAccount;
                entityManager.refresh(first, LockModeType.PESSIMISTIC_WRITE);
                entityManager.refresh(second, LockModeType.PESSIMISTIC_WRITE);

                // 5. Balance check and the actual move (on the locked rows)
                if (senderAccount.getBalance().compareTo(request.getAmount()) < 0) {
                        auditLogService.log("TRANSFER_FAILED", senderEmail,
                                        "Insufficient funds for transfer to " + request.getReceiverAccountNumber());
                        throw new InsufficientFundsException();
                }

                senderAccount.setBalance(senderAccount.getBalance().subtract(request.getAmount()));
                receiverAccount.setBalance(receiverAccount.getBalance().add(request.getAmount()));

                accountRepository.save(senderAccount);
                accountRepository.save(receiverAccount);

                // 6. Record the transaction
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

        private void validateOtp(User sender, String otpCode) {
                if (sender.getOtpCode() == null || sender.getOtpExpiry() == null) {
                        throw new InvalidOtpException("No active verification session found.");
                }

                if (sender.getOtpExpiry().isBefore(LocalDateTime.now())) {
                        throw new InvalidOtpException("Verification code expired");
                }

                if (!sender.getOtpCode().equals(otpCode)) {
                        throw new InvalidOtpException("Invalid verification code");
                }

                // One-time use: consume the code after a successful check
                sender.setOtpCode(null);
                userRepository.save(sender);
        }

}
