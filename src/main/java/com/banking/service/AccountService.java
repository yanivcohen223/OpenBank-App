package com.banking.service;

import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Random;

@Service
public class AccountService {

    private final AccountRepository accountRepository;

    public AccountService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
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

    private String generateAccountNumber() {
        Random random = new Random();
        String number;
        do {
            number = String.format("%010d", Math.abs(random.nextLong()) % 10000000000L);
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
