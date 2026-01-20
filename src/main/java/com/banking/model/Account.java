package com.banking.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(unique = true, nullable = false)
    private String accountNumber;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_type")
    private AccountType type;

    @Column(nullable = false)
    private BigDecimal balance;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User user;

    private Boolean isFrozen = false;

    @Column(name = "currency", nullable = true)
    private String currency = "USD";

    @Column(name = "target_date")
    private LocalDate targetDate;

    @Column(name = "goal_amount")
    private BigDecimal goalAmount;

    public Account() {
    }

    public Account(Long id, String accountNumber, String name, AccountType type, BigDecimal balance, User user,
            Boolean isFrozen, String currency, LocalDate targetDate, BigDecimal goalAmount) {
        this.id = id;
        this.accountNumber = accountNumber;
        this.name = name;
        this.type = type;
        this.balance = balance;
        this.user = user;
        this.isFrozen = isFrozen != null ? isFrozen : false;
        this.currency = currency != null ? currency : "USD";
        this.targetDate = targetDate;
        this.goalAmount = goalAmount;
    }

    public static AccountBuilder builder() {
        return new AccountBuilder();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public AccountType getType() {
        return type != null ? type : AccountType.CHECKING;
    }

    public void setType(AccountType type) {
        this.type = type;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public void setBalance(BigDecimal balance) {
        this.balance = balance;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Boolean getIsFrozen() {
        return isFrozen;
    }

    public void setIsFrozen(Boolean isFrozen) {
        this.isFrozen = isFrozen;
    }

    public String getCurrency() {
        return currency != null ? currency : "USD";
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public LocalDate getTargetDate() {
        return targetDate;
    }

    public void setTargetDate(LocalDate targetDate) {
        this.targetDate = targetDate;
    }

    public BigDecimal getGoalAmount() {
        return goalAmount;
    }

    public void setGoalAmount(BigDecimal goalAmount) {
        this.goalAmount = goalAmount;
    }

    public static class AccountBuilder {
        private Long id;
        private String accountNumber;
        private String name;
        private AccountType type;
        private BigDecimal balance;
        private User user;
        private Boolean isFrozen;
        private String currency;
        private LocalDate targetDate;
        private BigDecimal goalAmount;

        AccountBuilder() {
        }

        public AccountBuilder id(Long id) {
            this.id = id;
            return this;
        }

        public AccountBuilder accountNumber(String accountNumber) {
            this.accountNumber = accountNumber;
            return this;
        }

        public AccountBuilder name(String name) {
            this.name = name;
            return this;
        }

        public AccountBuilder type(AccountType type) {
            this.type = type;
            return this;
        }

        public AccountBuilder balance(BigDecimal balance) {
            this.balance = balance;
            return this;
        }

        public AccountBuilder user(User user) {
            this.user = user;
            return this;
        }

        public AccountBuilder isFrozen(Boolean isFrozen) {
            this.isFrozen = isFrozen;
            return this;
        }

        public AccountBuilder currency(String currency) {
            this.currency = currency;
            return this;
        }

        public AccountBuilder targetDate(LocalDate targetDate) {
            this.targetDate = targetDate;
            return this;
        }

        public AccountBuilder goalAmount(BigDecimal goalAmount) {
            this.goalAmount = goalAmount;
            return this;
        }

        public Account build() {
            return new Account(id, accountNumber, name, type, balance, user, isFrozen, currency, targetDate,
                    goalAmount);
        }

        public String toString() {
            return "Account.AccountBuilder(id=" + this.id + ", accountNumber=" + this.accountNumber + ", name="
                    + this.name + ", type=" + this.type + ", balance=" + this.balance + ", user=" + this.user
                    + ", isFrozen=" + this.isFrozen + ", currency=" + this.currency + ", targetDate=" + this.targetDate
                    + ", goalAmount=" + this.goalAmount + ")";
        }
    }
}
