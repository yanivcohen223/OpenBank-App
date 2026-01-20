package com.banking.controller;

import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.repository.CardRepository;
import com.banking.model.Card;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*")
public class TransactionController {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final CardRepository cardRepository;
    private final com.banking.service.TransactionService transactionService;

    public TransactionController(UserRepository userRepository, AccountRepository accountRepository,
            TransactionRepository transactionRepository, CardRepository cardRepository,
            com.banking.service.TransactionService transactionService) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.cardRepository = cardRepository;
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
            e.printStackTrace();
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Error fetching transactions: " + e.getMessage());
        }
    }
}
