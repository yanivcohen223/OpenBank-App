package com.banking.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
public class Card {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(unique = true, nullable = false, length = 16)
    private String cardNumber;

    @NotBlank
    @Column(length = 3)
    private String cvv;

    @NotNull
    private LocalDate expiryDate;

    @Column(length = 4)
    private String pin;

    @Column(name = "status", nullable = false)
    @Enumerated(EnumType.STRING)
    private CardStatus status = CardStatus.ACTIVE;

    @Column(name = "spending_limit")
    private BigDecimal spendingLimit;

    @Column(name = "monthly_spending", precision = 19, scale = 4, nullable = false)
    private BigDecimal monthlySpending = BigDecimal.ZERO;

    @Column(name = "type", length = 50, nullable = false)
    @Enumerated(EnumType.STRING)
    @jakarta.validation.constraints.NotNull
    private CardType type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Account account;

    @Column(name = "is_frozen", nullable = false)
    private boolean isFrozen = false;

    public Card() {
    }

    public Card(Long id, String cardNumber, String cvv, LocalDate expiryDate, String pin, CardStatus status,
            BigDecimal spendingLimit, BigDecimal monthlySpending, CardType type, Account account, boolean isFrozen) {
        this.id = id;
        this.cardNumber = cardNumber;
        this.cvv = cvv;
        this.expiryDate = expiryDate;
        this.pin = pin;
        this.status = status;
        this.spendingLimit = spendingLimit;
        this.monthlySpending = monthlySpending;
        this.type = type;
        this.account = account;
        this.isFrozen = isFrozen;
    }

    public static CardBuilder builder() {
        return new CardBuilder();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCardNumber() {
        return cardNumber;
    }

    public void setCardNumber(String cardNumber) {
        this.cardNumber = cardNumber;
    }

    public String getCvv() {
        return cvv;
    }

    public void setCvv(String cvv) {
        this.cvv = cvv;
    }

    public LocalDate getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(LocalDate expiryDate) {
        this.expiryDate = expiryDate;
    }

    public String getPin() {
        return pin;
    }

    public void setPin(String pin) {
        this.pin = pin;
    }

    public CardStatus getStatus() {
        return status;
    }

    public void setStatus(CardStatus status) {
        this.status = status;
    }

    public BigDecimal getSpendingLimit() {
        return spendingLimit;
    }

    public void setSpendingLimit(BigDecimal spendingLimit) {
        this.spendingLimit = spendingLimit;
    }

    public BigDecimal getMonthlySpending() {
        return monthlySpending;
    }

    public void setMonthlySpending(BigDecimal monthlySpending) {
        this.monthlySpending = monthlySpending;
    }

    public CardType getType() {
        return type;
    }

    public void setType(CardType type) {
        this.type = type;
    }

    public Account getAccount() {
        return account;
    }

    public void setAccount(Account account) {
        this.account = account;
    }

    public boolean isFrozen() {
        return isFrozen;
    }

    public void setFrozen(boolean frozen) {
        isFrozen = frozen;
    }

    public static class CardBuilder {
        private Long id;
        private String cardNumber;
        private String cvv;
        private LocalDate expiryDate;
        private String pin;
        private CardStatus status;
        private BigDecimal spendingLimit;
        private BigDecimal monthlySpending;
        private CardType type;
        private Account account;
        private boolean isFrozen;

        CardBuilder() {
        }

        public CardBuilder id(Long id) {
            this.id = id;
            return this;
        }

        public CardBuilder cardNumber(String cardNumber) {
            this.cardNumber = cardNumber;
            return this;
        }

        public CardBuilder cvv(String cvv) {
            this.cvv = cvv;
            return this;
        }

        public CardBuilder expiryDate(LocalDate expiryDate) {
            this.expiryDate = expiryDate;
            return this;
        }

        public CardBuilder pin(String pin) {
            this.pin = pin;
            return this;
        }

        public CardBuilder status(CardStatus status) {
            this.status = status;
            return this;
        }

        public CardBuilder spendingLimit(BigDecimal spendingLimit) {
            this.spendingLimit = spendingLimit;
            return this;
        }

        public CardBuilder monthlySpending(BigDecimal monthlySpending) {
            this.monthlySpending = monthlySpending;
            return this;
        }

        public CardBuilder type(CardType type) {
            this.type = type;
            return this;
        }

        public CardBuilder account(Account account) {
            this.account = account;
            return this;
        }

        public CardBuilder isFrozen(boolean isFrozen) {
            this.isFrozen = isFrozen;
            return this;
        }

        public Card build() {
            return new Card(id, cardNumber, cvv, expiryDate, pin, status, spendingLimit, monthlySpending, type,
                    account, isFrozen);
        }

        public String toString() {
            return "Card.CardBuilder(id=" + this.id + ", cardNumber=" + this.cardNumber + ", cvv=" + this.cvv
                    + ", expiryDate=" + this.expiryDate + ", pin=" + this.pin + ", status=" + this.status
                    + ", spendingLimit=" + this.spendingLimit + ", monthlySpending=" + this.monthlySpending
                    + ", type=" + this.type + ", account=" + this.account + ", isFrozen=" + this.isFrozen
                    + ")";
        }
    }
}
