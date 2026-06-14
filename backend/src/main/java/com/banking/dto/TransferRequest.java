package com.banking.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public class TransferRequest {
    @NotBlank(message = "Receiver account number is required")
    private String receiverAccountNumber;

    private String senderAccountNumber; // Optional: If null, uses default/primary

    @Min(value = 1, message = "Transfer amount must be at least 1")
    private BigDecimal amount;

    private String note;

    private String otpCode;

    public TransferRequest() {
    }

    public TransferRequest(String receiverAccountNumber, String senderAccountNumber, BigDecimal amount,
            String note, String otpCode) {
        this.receiverAccountNumber = receiverAccountNumber;
        this.senderAccountNumber = senderAccountNumber;
        this.amount = amount;
        this.note = note;
        this.otpCode = otpCode;
    }

    public static TransferRequestBuilder builder() {
        return new TransferRequestBuilder();
    }

    public String getReceiverAccountNumber() {
        return receiverAccountNumber;
    }

    public void setReceiverAccountNumber(String receiverAccountNumber) {
        this.receiverAccountNumber = receiverAccountNumber;
    }

    public String getSenderAccountNumber() {
        return senderAccountNumber;
    }

    public void setSenderAccountNumber(String senderAccountNumber) {
        this.senderAccountNumber = senderAccountNumber;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public String getOtpCode() {
        return otpCode;
    }

    public void setOtpCode(String otpCode) {
        this.otpCode = otpCode;
    }

    public static class TransferRequestBuilder {
        private String receiverAccountNumber;
        private String senderAccountNumber;
        private BigDecimal amount;
        private String note;
        private String otpCode;

        TransferRequestBuilder() {
        }

        public TransferRequestBuilder receiverAccountNumber(String receiverAccountNumber) {
            this.receiverAccountNumber = receiverAccountNumber;
            return this;
        }

        public TransferRequestBuilder senderAccountNumber(String senderAccountNumber) {
            this.senderAccountNumber = senderAccountNumber;
            return this;
        }

        public TransferRequestBuilder amount(BigDecimal amount) {
            this.amount = amount;
            return this;
        }

        public TransferRequestBuilder note(String note) {
            this.note = note;
            return this;
        }

        public TransferRequestBuilder otpCode(String otpCode) {
            this.otpCode = otpCode;
            return this;
        }

        public TransferRequest build() {
            return new TransferRequest(receiverAccountNumber, senderAccountNumber, amount, note, otpCode);
        }
    }
}
