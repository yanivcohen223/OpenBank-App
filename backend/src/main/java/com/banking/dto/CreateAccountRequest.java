package com.banking.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.LocalDate;

public class CreateAccountRequest {
    @NotBlank(message = "Account name is required")
    private String name;

    // "SAVINGS", "BUSINESS", "CHECKING" (Default)
    private String type;

    // If provided, we assume linking an external verified account
    private String externalAccountId;

    private String currency; // New field for FX logic
    private BigDecimal initialBalance; // New field for initial deposit
    private LocalDate targetDate;
    private BigDecimal goalAmount;

    public CreateAccountRequest() {
    }

    public CreateAccountRequest(String name, String type, String externalAccountId, String currency,
            BigDecimal initialBalance, LocalDate targetDate, BigDecimal goalAmount) {
        this.name = name;
        this.type = type;
        this.externalAccountId = externalAccountId;
        this.currency = currency;
        this.initialBalance = initialBalance;
        this.targetDate = targetDate;
        this.goalAmount = goalAmount;
    }

    public static CreateAccountRequestBuilder builder() {
        return new CreateAccountRequestBuilder();
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getExternalAccountId() {
        return externalAccountId;
    }

    public void setExternalAccountId(String externalAccountId) {
        this.externalAccountId = externalAccountId;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public BigDecimal getInitialBalance() {
        return initialBalance;
    }

    public void setInitialBalance(BigDecimal initialBalance) {
        this.initialBalance = initialBalance;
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

    public static class CreateAccountRequestBuilder {
        private String name;
        private String type;
        private String externalAccountId;
        private String currency; // New
        private BigDecimal initialBalance; // New
        private LocalDate targetDate;
        private BigDecimal goalAmount;

        CreateAccountRequestBuilder() {
        }

        public CreateAccountRequestBuilder name(String name) {
            this.name = name;
            return this;
        }

        public CreateAccountRequestBuilder type(String type) {
            this.type = type;
            return this;
        }

        public CreateAccountRequestBuilder externalAccountId(String externalAccountId) {
            this.externalAccountId = externalAccountId;
            return this;
        }

        public CreateAccountRequestBuilder currency(String currency) {
            this.currency = currency;
            return this;
        }

        public CreateAccountRequestBuilder initialBalance(BigDecimal initialBalance) {
            this.initialBalance = initialBalance;
            return this;
        }

        public CreateAccountRequestBuilder targetDate(LocalDate targetDate) {
            this.targetDate = targetDate;
            return this;
        }

        public CreateAccountRequestBuilder goalAmount(BigDecimal goalAmount) {
            this.goalAmount = goalAmount;
            return this;
        }

        public CreateAccountRequest build() {
            return new CreateAccountRequest(name, type, externalAccountId, currency, initialBalance, targetDate,
                    goalAmount);
        }

        public String toString() {
            return "CreateAccountRequest.CreateAccountRequestBuilder(name=" + this.name + ", type=" + this.type
                    + ", externalAccountId=" + this.externalAccountId + ", currency=" + this.currency
                    + ", initialBalance=" + this.initialBalance + ", targetDate=" + this.targetDate
                    + ", goalAmount=" + this.goalAmount + ")";
        }
    }
}
