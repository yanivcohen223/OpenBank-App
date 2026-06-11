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

                // 4. Re-acquire both rows under PESSIMISTIC_WRITE locks so two
                // concurrent transfers can't both read the same stale balance
                // (lost update). Locks are taken in account-number order to
                // avoid a deadlock when A->B and B->A run at the same time.
                String first = senderAccount.getAccountNumber().compareTo(receiverAccount.getAccountNumber()) < 0
                                ? senderAccount.getAccountNumber()
                                : receiverAccount.getAccountNumber();
                String second = first.equals(senderAccount.getAccountNumber())
                                ? receiverAccount.getAccountNumber()
                                : senderAccount.getAccountNumber();

                Account firstLocked = accountRepository.findByAccountNumberForUpdate(first)
                                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + first));
                Account secondLocked = accountRepository.findByAccountNumberForUpdate(second)
                                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + second));

                Account lockedSender = firstLocked.getAccountNumber().equals(senderAccount.getAccountNumber())
                                ? firstLocked
                                : secondLocked;
                Account lockedReceiver = lockedSender == firstLocked ? secondLocked : firstLocked;

                // 5. Balance check and the actual move (on the locked rows)
                if (lockedSender.getBalance().compareTo(request.getAmount()) < 0) {
                        auditLogService.log("TRANSFER_FAILED", senderEmail,
                                        "Insufficient funds for transfer to " + request.getReceiverAccountNumber());
                        throw new InsufficientFundsException();
                }

                lockedSender.setBalance(lockedSender.getBalance().subtract(request.getAmount()));
                lockedReceiver.setBalance(lockedReceiver.getBalance().add(request.getAmount()));

                accountRepository.save(lockedSender);
                accountRepository.save(lockedReceiver);

                // 6. Record the transaction
                Transaction transaction = Transaction.builder()
                                .senderAccountNumber(lockedSender.getAccountNumber())
                                .receiverAccountNumber(lockedReceiver.getAccountNumber())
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
