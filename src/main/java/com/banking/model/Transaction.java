package com.banking.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bank_transactions")
@SuppressWarnings("null")
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String senderAccountNumber;

    @Column(nullable = false)
    private String receiverAccountNumber;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    @Column(nullable = false)
    private String category; // e.g. "Food", "Transport"

    @Column(name = "card_id")
    private Long cardId;

    @Enumerated(EnumType.STRING)
    private TransactionType type;

    public enum TransactionType {
        TRANSFER,
        DEPOSIT, // For initial bonus
        WITHDRAWAL // Future use
    }

    public Transaction() {
    }

    public Transaction(Long id, String senderAccountNumber, String receiverAccountNumber, BigDecimal amount,
            LocalDateTime timestamp, String category, TransactionType type, Long cardId) {
        this.id = id;
        this.senderAccountNumber = senderAccountNumber;
        this.receiverAccountNumber = receiverAccountNumber;
        this.amount = amount;
        this.timestamp = timestamp;
        this.category = category;
        this.type = type;
        this.cardId = cardId;
    }

    public static TransactionBuilder builder() {
        return new TransactionBuilder();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSenderAccountNumber() {
        return senderAccountNumber;
    }

    public void setSenderAccountNumber(String senderAccountNumber) {
        this.senderAccountNumber = senderAccountNumber;
    }

    public String getReceiverAccountNumber() {
        return receiverAccountNumber;
    }

    public void setReceiverAccountNumber(String receiverAccountNumber) {
        this.receiverAccountNumber = receiverAccountNumber;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        this.type = type;
    }

    public Long getCardId() {
        return cardId;
    }

    public void setCardId(Long cardId) {
        this.cardId = cardId;
    }

    public static class TransactionBuilder {
        private Long id;
        private String senderAccountNumber;
        private String receiverAccountNumber;
        private BigDecimal amount;
        private LocalDateTime timestamp;
        private String category;
        private TransactionType type;
        private Long cardId;

        TransactionBuilder() {
        }

        public TransactionBuilder id(Long id) {
            this.id = id;
            return this;
        }

        public TransactionBuilder senderAccountNumber(String senderAccountNumber) {
            this.senderAccountNumber = senderAccountNumber;
            return this;
        }

        public TransactionBuilder receiverAccountNumber(String receiverAccountNumber) {
            this.receiverAccountNumber = receiverAccountNumber;
            return this;
        }

        public TransactionBuilder amount(BigDecimal amount) {
            this.amount = amount;
            return this;
        }

        public TransactionBuilder timestamp(LocalDateTime timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public TransactionBuilder category(String category) {
            this.category = category;
            return this;
        }

        public TransactionBuilder type(TransactionType type) {
            this.type = type;
            return this;
        }

        public TransactionBuilder cardId(Long cardId) {
            this.cardId = cardId;
            return this;
        }

        public Transaction build() {
            return new Transaction(id, senderAccountNumber, receiverAccountNumber, amount, timestamp, category, type,
                    cardId);
        }

        public String toString() {
            return "Transaction.TransactionBuilder(id=" + this.id + ", senderAccountNumber=" + this.senderAccountNumber
                    + ", receiverAccountNumber=" + this.receiverAccountNumber + ", amount=" + this.amount
                    + ", timestamp=" + this.timestamp + ", category=" + this.category + ", type=" + this.type + ")";
        }
    }
}
