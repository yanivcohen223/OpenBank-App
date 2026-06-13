package com.banking.service;

import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.security.SecureRandom;

/**
 * Account lifecycle logic: lazy creation of a default checking account,
 * and account closure with a balance sweep into the user's checking account.
 */
@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public List<Account> getAccountsByUser(User user) {
        List<Account> accounts = accountRepository.findByUserId(user.getId());

        if (accounts.isEmpty()) {
            Account defaultAccount = createDefaultAccount(user);
            return List.of(defaultAccount);
        }

        return accounts;
    }

    @Transactional
    public Account createDefaultAccount(User user) {
        String accountNumber = generateAccountNumber();
        Account account = Account.builder()
                .user(user)
                .name("Main Account")
                .type(AccountType.CHECKING)
                .accountNumber(accountNumber)
                .balance(BigDecimal.ZERO)
                .currency("USD")
                .isFrozen(false)
                .build();
        return accountRepository.save(account);
    }

    @Transactional
    public String deleteAccount(Long accountId, User user) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (!account.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Unauthorized: Account does not belong to user");
        }

        List<Account> userAccounts = accountRepository.findByUserId(user.getId());
        if (userAccounts.size() <= 1) {
            throw new RuntimeException("Cannot close your only remaining account.");
        }

        String message = "Account closed successfully.";

        // Any remaining balance is swept into another checking account (recorded as a transfer) before deletion.
        if (account.getBalance().compareTo(BigDecimal.ZERO) > 0) {
            Account targetAccount = userAccounts.stream()
                    .filter(a -> a.getType() == AccountType.CHECKING && !a.getId().equals(account.getId()))
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException(
                            "Cannot close account: No primary checking account found to receive funds."));

            BigDecimal amount = account.getBalance();
            targetAccount.setBalance(targetAccount.getBalance().add(amount));
            account.setBalance(BigDecimal.ZERO);

            Transaction transaction = new Transaction();
            transaction.setSenderAccountNumber(account.getAccountNumber());
            transaction.setReceiverAccountNumber(targetAccount.getAccountNumber());
            transaction.setAmount(amount);
            transaction.setTimestamp(LocalDateTime.now());
            transaction.setType(Transaction.TransactionType.TRANSFER);
            transaction.setCategory("Account Closure");

            accountRepository.save(targetAccount);
            transactionRepository.save(transaction);

            message += " " + amount + " has been moved to your Checking account.";
        }

        accountRepository.delete(account);
        return message;
    }

    // Generates a random 10-digit account number, retrying until unique.
    private String generateAccountNumber() {
        SecureRandom random = new SecureRandom();
        String number;
        do {
            number = String.format("%010d", Math.abs(random.nextLong()) % 10000000000L); // Ensure positive 10 digit
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
