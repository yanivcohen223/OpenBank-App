package com.banking.repository;

import com.banking.model.Account;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByAccountNumber(String accountNumber);

    /**
     * SELECT ... FOR UPDATE - takes a row lock until the surrounding
     * transaction commits, so concurrent transfers on the same account
     * serialize instead of both reading the same stale balance.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.accountNumber = :accountNumber")
    Optional<Account> findByAccountNumberForUpdate(@Param("accountNumber") String accountNumber);

    List<Account> findByUserId(Long userId);

    boolean existsByAccountNumber(String accountNumber);

    List<Account> findByUser(com.banking.model.User user);

    long countByUserAndType(com.banking.model.User user, com.banking.model.AccountType type);

    long countByUserAndTypeAndCurrency(com.banking.model.User user, com.banking.model.AccountType type,
            String currency);
}
