package com.banking.repository;

import com.banking.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
        List<Transaction> findBySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(String sender,
                        String receiver);

        // For chart data (last 5 transactions)
        List<Transaction> findTop5BySenderAccountNumberOrReceiverAccountNumberOrderByTimestampDesc(String sender,
                        String receiver);
}
