package com.banking.repository;

import com.banking.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
        List<Transaction> findBySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(String sender,
                        String receiver);

        // New: Find by LIST of account numbers (for user dashboard/history)
        List<Transaction> findBySenderAccountNumberInOrReceiverAccountNumberInOrderByTimestampDesc(
                        List<String> senderAccountNumbers,
                        List<String> receiverAccountNumbers);

        // For chart data (last 5 transactions)
        List<Transaction> findTop5BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(String sender,
                        String receiver);

        // For dashboard history (last 10 transactions)
        List<Transaction> findTop10BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(String sender,
                        String receiver);

        @org.springframework.data.jpa.repository.Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.senderAccountNumber = :accountNumber AND t.timestamp >= :startDate")
        java.math.BigDecimal calculateMonthlySpending(String accountNumber, java.time.LocalDateTime startDate);

        java.util.List<Transaction> findByCardIdOrderByTimestampDesc(Long cardId);

        List<Transaction> findBySenderAccountNumberAndTypeAndTimestampAfterOrderByTimestampDesc(
                        String senderAccountNumber,
                        Transaction.TransactionType type,
                        java.time.LocalDateTime timestamp);

        List<Transaction> findBySenderAccountNumberAndTypeAndTimestampAfterOrderByTimestampDesc(
                        String senderAccountNumber,
                        Transaction.TransactionType type,
                        java.time.LocalDateTime timestamp,
                        org.springframework.data.domain.Pageable pageable);

        List<Transaction> findByCardId(Long cardId);
}
