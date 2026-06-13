package com.banking.controller;

import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * REST endpoints for transactions: spending-by-category summary, per-card
 * history, transfers, the recent outgoing-transfer feed, and OTP delivery
 * (email or simulated SMS) used to verify transfers.
 */
@RestController
@RequestMapping("/api/transactions")
@SuppressWarnings("null")
public class TransactionController {

    private static final Logger log = LoggerFactory.getLogger(TransactionController.class);

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final com.banking.service.TransactionService transactionService;
    @Autowired
    private org.springframework.mail.javamail.JavaMailSender mailSender;

    public TransactionController(UserRepository userRepository, AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            com.banking.service.TransactionService transactionService) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.transactionService = transactionService;
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, BigDecimal>> getTransactionSummary(
            @AuthenticationPrincipal UserDetails userDetails) {
        @SuppressWarnings("null")
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        Account account = accountRepository.findByUserId(user.getId()).get(0);

        List<Transaction> transactions = transactionRepository
                .findBySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(
                        account.getAccountNumber(), account.getAccountNumber());

        Map<String, BigDecimal> summary = new HashMap<>();

        for (Transaction tx : transactions) {
            // Only count expenses (where user is sender) for spending chart?
            // Or all? "Spending Categories" usually implies expenses.
            // If type is TRANSFER and sender is user, it's an expense/transfer out.

            boolean isExpense = tx.getSenderAccountNumber().equals(account.getAccountNumber())
                    && tx.getType() == Transaction.TransactionType.TRANSFER;

            // What about withdrawals (future)?

            if (isExpense) {
                String category = tx.getCategory();
                if (category == null)
                    category = "Uncategorized";

                summary.merge(category, tx.getAmount(), BigDecimal::add);
            }
        }

        // Add some dummy data if empty for demo purposes?
        // User requested "Fetch chart data", so let's stick to real data + logic.
        // If data is empty, maybe return empty map.

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/card/{cardId}")
    public List<Transaction> getTransactionsByCard(@PathVariable Long cardId) {
        try {
            return transactionService.getTransactionsByCard(cardId);
        } catch (Exception e) {
            log.error("Error fetching transactions for card {}", cardId, e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Error fetching transactions: " + e.getMessage());
        }
    }

    @org.springframework.web.bind.annotation.PostMapping("/transfer")
    public ResponseEntity<?> transfer(@AuthenticationPrincipal UserDetails userDetails,
            @org.springframework.web.bind.annotation.RequestBody com.banking.dto.TransferRequest request) {
        // Business failures (insufficient funds, bad OTP, ...) are domain
        // exceptions mapped to proper statuses by GlobalExceptionHandler.
        transactionService.transfer(userDetails.getUsername(), request);
        return ResponseEntity.ok("Transfer successful");
    }

    @GetMapping("/history")
    public List<Transaction> getRecentTransactions(@AuthenticationPrincipal UserDetails userDetails,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "0") int page,
            @org.springframework.web.bind.annotation.RequestParam(defaultValue = "50") int size) {
        User user = userRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        List<Account> accounts = accountRepository.findByUserId(user.getId());

        if (accounts.isEmpty()) {
            log.debug("No accounts found for user: {}", user.getEmail());
            return List.of();
        }

        String accNum = accounts.get(0).getAccountNumber();
        java.time.LocalDateTime thirtyDaysAgo = java.time.LocalDateTime.now().minusDays(30);

        log.debug("Searching transactions for Account: {} after {}", accNum, thirtyDaysAgo);

        // Paged so the payload stays bounded as history grows; the response
        // shape (a plain array) is unchanged for the frontend.
        return transactionRepository.findBySenderAccountNumberAndTypeAndTimestampAfterOrderByTimestampDesc(
                accNum,
                Transaction.TransactionType.TRANSFER,
                thirtyDaysAgo,
                org.springframework.data.domain.PageRequest.of(page, Math.min(size, 200)));
    }

    @org.springframework.web.bind.annotation.PostMapping("/request-otp")
    public ResponseEntity<?> requestOtp(@AuthenticationPrincipal UserDetails userDetails,
            @org.springframework.web.bind.annotation.RequestParam String channel,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String phoneNumber) {

        // 1. שליפת המשתמש מה-DB
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 2. טיפול בעדכון טלפון (רק אם בחר SMS ואין לו טלפון ב-DB)
        if ("sms".equalsIgnoreCase(channel)) {
            if (user.getPhoneNumber() == null || user.getPhoneNumber().isEmpty()) {
                if (phoneNumber != null && !phoneNumber.isEmpty()) {
                    user.setPhoneNumber(phoneNumber);
                    userRepository.save(user);
                    log.info(">>> Security Update: Linked new phone {} to user {}", phoneNumber, user.getEmail());
                } else {
                    return ResponseEntity.badRequest().body("Phone number is required for SMS verification.");
                }
            }
        }

        // 3. יצירת קוד ה-OTP (6 ספרות)
        String otp = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
        user.setOtpCode(otp);
        user.setOtpExpiry(java.time.LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        // 4. לוגיקת שליחה לפי הערוץ הנבחר
        try {
            if ("email".equalsIgnoreCase(channel)) {
                // שליחה דרך Gmail
                org.springframework.mail.SimpleMailMessage message = new org.springframework.mail.SimpleMailMessage();
                message.setTo(user.getEmail());
                message.setSubject("Verification Code - Horizon Bank");
                message.setText("Hello " + user.getFullName() + ",\n\n" +
                        "Your verification code is: " + otp + "\n" +
                        "This code will expire in 5 minutes.");

                mailSender.send(message);
                log.info(">>> OTP Mail sent successfully to {}", user.getEmail());

            } else if ("sms".equalsIgnoreCase(channel)) {
                // סימולציה של SMS בטרמינל + לינק לוואטסאפ
                String verifiedPhone = user.getPhoneNumber();
                String waLink = "https://wa.me/" + verifiedPhone.replaceAll("[^0-9]", "") +
                        "?text=Your%20Horizon%20Bank%20code%20is:%20" + otp;

                // Dev-only simulation: OTP is surfaced in the log because no real SMS provider is wired.
                log.info("\n--- SECURITY NOTIFICATION (SMS SIMULATION) ---\nTARGET PHONE: {}\nOTP CODE: {}\nSIMULATION LINK: {}\n----------------------------------------------\n",
                        verifiedPhone, otp, waLink);
            }
        } catch (Exception e) {
            log.warn("Could not process {} delivery: {}", channel, e.getMessage());
        }

        // 5. תמיד מדפיסים לטרמינל לגיבוי בפיתוח
        // Dev-only simulation: OTP is surfaced in the log because no real SMS provider is wired.
        log.info("\n******************************************\nDEBUG OTP: {} (Sent via {})\n******************************************",
                otp, channel);

        // 6. החזרת תשובה חיובית ל-React
        java.util.Map<String, String> response = new java.util.HashMap<>();
        response.put("message", "OTP generated and sent via " + channel);
        return ResponseEntity.ok(response);
    }
}
