package com.banking.dto;

import java.math.BigDecimal;

public class CardDTO {
    private Long id;
    private String cardNumber;
    private String cardHolder;
    private String expiryDate;
    private BigDecimal balance;
    private BigDecimal monthlySpending;
    private double limit;
    private String type;
    private String status;
    private String pin;
    private String cvv;
    private Long accountId;

    public CardDTO() {
    }

    public CardDTO(Long id, String cardNumber, String cardHolder, String expiryDate, BigDecimal balance,
            BigDecimal monthlySpending, double limit,
            String type, String status, String pin, String cvv, Long accountId) {
        this.id = id;
        this.cardNumber = cardNumber;
        this.cardHolder = cardHolder;
        this.expiryDate = expiryDate;
        this.balance = balance;
        this.monthlySpending = monthlySpending;
        this.limit = limit;
        this.type = type;
        this.status = status;
        this.pin = pin;
        this.cvv = cvv;
        this.accountId = accountId;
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

    public String getCardHolder() {
        return cardHolder;
    }

    public void setCardHolder(String cardHolder) {
        this.cardHolder = cardHolder;
    }

    public String getExpiryDate() {
        return expiryDate;
    }

    public void setExpiryDate(String expiryDate) {
        this.expiryDate = expiryDate;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public void setBalance(BigDecimal balance) {
        this.balance = balance;
    }

    public BigDecimal getMonthlySpending() {
        return monthlySpending;
    }

    public void setMonthlySpending(BigDecimal monthlySpending) {
        this.monthlySpending = monthlySpending;
    }

    public double getLimit() {
        return limit;
    }

    public void setLimit(double limit) {
        this.limit = limit;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPin() {
        return pin;
    }

    public void setPin(String pin) {
        this.pin = pin;
    }

    public String getCvv() {
        return cvv;
    }

    public void setCvv(String cvv) {
        this.cvv = cvv;
    }

    public Long getAccountId() {
        return accountId;
    }

    public void setAccountId(Long accountId) {
        this.accountId = accountId;
    }
}
