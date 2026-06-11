package com.banking.integration;

import com.banking.dto.TransferRequest;
import com.banking.exception.InsufficientFundsException;
import com.banking.model.Account;
import com.banking.model.AccountType;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import com.banking.service.AuditLogService;
import com.banking.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import jakarta.persistence.EntityManager;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Runs the real transfer logic against a real PostgreSQL (Testcontainers)
 * to prove the pessimistic locking prevents lost updates: many concurrent
 * transfers must move exactly the right amount of money - no more, no less.
 *
 * Note: the test class disables the default test transaction so each worker
 * thread runs its own committed transaction, like real requests would.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class TransferConcurrencyTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void datasourceProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
    }

    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private PlatformTransactionManager txManager;

    @Autowired
    private EntityManager entityManager;

    private TransactionService transactionService;
    private TransactionTemplate tx;

    private static final String OWNER_EMAIL = "owner@bank.com";
    private static final String CHECKING = "1111111111";
    private static final String SAVINGS = "2222222222";

    @BeforeEach
    void setUp() {
        transactionService = new TransactionService(accountRepository, transactionRepository,
                userRepository, Mockito.mock(AuditLogService.class), entityManager);
        tx = new TransactionTemplate(txManager);

        transactionRepository.deleteAll();
        accountRepository.deleteAll();
        userRepository.deleteAll();

        User owner = new User();
        owner.setEmail(OWNER_EMAIL);
        owner.setFullName("Owner");
        owner.setPassword("irrelevant");
        owner = userRepository.save(owner);

        createAccount(owner, CHECKING, "1000.00");
        createAccount(owner, SAVINGS, "100.00");
    }

    private void createAccount(User owner, String number, String balance) {
        Account account = new Account();
        account.setAccountNumber(number);
        account.setName("Account " + number);
        account.setType(AccountType.CHECKING);
        account.setBalance(new BigDecimal(balance));
        account.setCurrency("USD");
        account.setUser(owner);
        accountRepository.save(account);
    }

    private TransferRequest transferRequest(String amount) {
        // Same-owner transfer: OTP not required, which keeps the test focused
        // on the concurrency behaviour.
        return TransferRequest.builder()
                .senderAccountNumber(CHECKING)
                .receiverAccountNumber(SAVINGS)
                .amount(new BigDecimal(amount))
                .build();
    }

    private int runConcurrently(int threads, Runnable action) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        AtomicInteger failures = new AtomicInteger();

        for (int i = 0; i < threads; i++) {
            pool.submit(() -> {
                try {
                    start.await();
                    action.run();
                } catch (Exception e) {
                    failures.incrementAndGet();
                } finally {
                    done.countDown();
                }
            });
        }
        start.countDown();
        assertTrue(done.await(60, TimeUnit.SECONDS), "Concurrent transfers timed out");
        pool.shutdown();
        return failures.get();
    }

    @Test
    void concurrentTransfers_DoNotLoseUpdates() throws InterruptedException {
        int transfers = 20;

        int failures = runConcurrently(transfers,
                () -> tx.executeWithoutResult(s -> transactionService.transfer(OWNER_EMAIL, transferRequest("10.00"))));

        assertEquals(0, failures, "No transfer should fail with sufficient funds");

        BigDecimal checking = accountRepository.findByAccountNumber(CHECKING).orElseThrow().getBalance();
        BigDecimal savings = accountRepository.findByAccountNumber(SAVINGS).orElseThrow().getBalance();

        // Without row locks, several transfers read the same stale balance and
        // the final amounts drift. With locks these are exact.
        assertEquals(0, checking.compareTo(new BigDecimal("800.00")), "Checking should be exactly 1000 - 20*10");
        assertEquals(0, savings.compareTo(new BigDecimal("300.00")), "Savings should be exactly 100 + 20*10");
        assertEquals(transfers, transactionRepository.count());
    }

    @Test
    void concurrentTransfers_CannotOverdraw() throws InterruptedException {
        // Only 1000.00 available; 15 concurrent attempts of 100.00 - exactly
        // 10 must succeed and the account must never go negative.
        int attempts = 15;

        int failures = runConcurrently(attempts,
                () -> tx.executeWithoutResult(s -> transactionService.transfer(OWNER_EMAIL, transferRequest("100.00"))));

        assertEquals(5, failures, "Exactly the attempts beyond the balance must fail");

        BigDecimal checking = accountRepository.findByAccountNumber(CHECKING).orElseThrow().getBalance();
        assertEquals(0, checking.compareTo(BigDecimal.ZERO.setScale(2)), "Account must be fully drained, never negative");
        assertEquals(10, transactionRepository.count());
    }

    @Test
    void transfer_WithInsufficientFunds_RollsBackCleanly() {
        assertThrows(InsufficientFundsException.class,
                () -> tx.executeWithoutResult(s -> transactionService.transfer(OWNER_EMAIL, transferRequest("99999.00"))));

        BigDecimal checking = accountRepository.findByAccountNumber(CHECKING).orElseThrow().getBalance();
        assertEquals(0, checking.compareTo(new BigDecimal("1000.00")), "Balance untouched after failed transfer");
        assertEquals(0, transactionRepository.count());
    }
}
