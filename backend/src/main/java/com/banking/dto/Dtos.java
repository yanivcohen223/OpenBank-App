package com.banking.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;

public class Dtos {

    public static class RegisterRequest {
        @NotBlank(message = "Full name is required")
        private String fullName;

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        private String email;

        @NotBlank(message = "Password is required")
        @Pattern(regexp = "^(?=.*[A-Z])(?=.*[!@#$&*])(?=.*[0-9]).{8,}$", message = "Password must be at least 8 characters, include 1 uppercase, 1 special char, and 1 number")
        private String password;

        private String phoneNumber;
        private String address;

        public RegisterRequest() {
        }

        public RegisterRequest(String fullName, String email, String password, String phoneNumber, String address) {
            this.fullName = fullName;
            this.email = email;
            this.password = password;
            this.phoneNumber = phoneNumber;
            this.address = address;
        }

        public static RegisterRequestBuilder builder() {
            return new RegisterRequestBuilder();
        }

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getPhoneNumber() {
            return phoneNumber;
        }

        public void setPhoneNumber(String phoneNumber) {
            this.phoneNumber = phoneNumber;
        }

        public String getAddress() {
            return address;
        }

        public void setAddress(String address) {
            this.address = address;
        }

        public static class RegisterRequestBuilder {
            private String fullName;
            private String email;
            private String password;
            private String phoneNumber;
            private String address;

            RegisterRequestBuilder() {
            }

            public RegisterRequestBuilder fullName(String fullName) {
                this.fullName = fullName;
                return this;
            }

            public RegisterRequestBuilder email(String email) {
                this.email = email;
                return this;
            }

            public RegisterRequestBuilder password(String password) {
                this.password = password;
                return this;
            }

            public RegisterRequestBuilder phoneNumber(String phoneNumber) {
                this.phoneNumber = phoneNumber;
                return this;
            }

            public RegisterRequestBuilder address(String address) {
                this.address = address;
                return this;
            }

            public RegisterRequest build() {
                return new RegisterRequest(fullName, email, password, phoneNumber, address);
            }

            public String toString() {
                return "Dtos.RegisterRequest.RegisterRequestBuilder(fullName=" + this.fullName + ", email=" + this.email
                        + ", password=" + this.password + ", phoneNumber=" + this.phoneNumber + ", address="
                        + this.address + ")";
            }
        }
    }

    public static class UpdateProfileRequest {
        private String phoneNumber;
        private String address;

        public UpdateProfileRequest() {
        }

        public UpdateProfileRequest(String phoneNumber, String address) {
            this.phoneNumber = phoneNumber;
            this.address = address;
        }

        public static UpdateProfileRequestBuilder builder() {
            return new UpdateProfileRequestBuilder();
        }

        public String getPhoneNumber() {
            return phoneNumber;
        }

        public void setPhoneNumber(String phoneNumber) {
            this.phoneNumber = phoneNumber;
        }

        public String getAddress() {
            return address;
        }

        public void setAddress(String address) {
            this.address = address;
        }

        public static class UpdateProfileRequestBuilder {
            private String phoneNumber;
            private String address;

            UpdateProfileRequestBuilder() {
            }

            public UpdateProfileRequestBuilder phoneNumber(String phoneNumber) {
                this.phoneNumber = phoneNumber;
                return this;
            }

            public UpdateProfileRequestBuilder address(String address) {
                this.address = address;
                return this;
            }

            public UpdateProfileRequest build() {
                return new UpdateProfileRequest(phoneNumber, address);
            }

            public String toString() {
                return "Dtos.UpdateProfileRequest.UpdateProfileRequestBuilder(phoneNumber=" + this.phoneNumber
                        + ", address=" + this.address + ")";
            }
        }
    }

    public static class CreateCardRequest {
        private String cardType; // VISA, MASTERCARD, AMEX, DINERS

        public CreateCardRequest() {
        }

        public CreateCardRequest(String cardType) {
            this.cardType = cardType;
        }

        public static CreateCardRequestBuilder builder() {
            return new CreateCardRequestBuilder();
        }

        public String getCardType() {
            return cardType;
        }

        public void setCardType(String cardType) {
            this.cardType = cardType;
        }

        public static class CreateCardRequestBuilder {
            private String cardType;

            CreateCardRequestBuilder() {
            }

            public CreateCardRequestBuilder cardType(String cardType) {
                this.cardType = cardType;
                return this;
            }

            public CreateCardRequest build() {
                return new CreateCardRequest(cardType);
            }

            public String toString() {
                return "Dtos.CreateCardRequest.CreateCardRequestBuilder(cardType=" + this.cardType + ")";
            }
        }
    }

    public static class LoginRequest {
        @NotBlank(message = "Email is required")
        @Email
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        public LoginRequest() {
        }

        public LoginRequest(String email, String password) {
            this.email = email;
            this.password = password;
        }

        public static LoginRequestBuilder builder() {
            return new LoginRequestBuilder();
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public static class LoginRequestBuilder {
            private String email;
            private String password;

            LoginRequestBuilder() {
            }

            public LoginRequestBuilder email(String email) {
                this.email = email;
                return this;
            }

            public LoginRequestBuilder password(String password) {
                this.password = password;
                return this;
            }

            public LoginRequest build() {
                return new LoginRequest(email, password);
            }

            public String toString() {
                return "Dtos.LoginRequest.LoginRequestBuilder(email=" + this.email + ", password=" + this.password
                        + ")";
            }
        }
    }

    public static class AuthResponse {
        private String token;
        private String role;
        private String fullName;

        public AuthResponse() {
        }

        public AuthResponse(String token, String role, String fullName) {
            this.token = token;
            this.role = role;
            this.fullName = fullName;
        }

        public static AuthResponseBuilder builder() {
            return new AuthResponseBuilder();
        }

        public String getToken() {
            return token;
        }

        public void setToken(String token) {
            this.token = token;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public static class AuthResponseBuilder {
            private String token;
            private String role;
            private String fullName;

            AuthResponseBuilder() {
            }

            public AuthResponseBuilder token(String token) {
                this.token = token;
                return this;
            }

            public AuthResponseBuilder role(String role) {
                this.role = role;
                return this;
            }

            public AuthResponseBuilder fullName(String fullName) {
                this.fullName = fullName;
                return this;
            }

            public AuthResponse build() {
                return new AuthResponse(token, role, fullName);
            }

            public String toString() {
                return "Dtos.AuthResponse.AuthResponseBuilder(token=" + this.token + ", role=" + this.role
                        + ", fullName=" + this.fullName + ")";
            }
        }
    }

    public static class TransferRequest {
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

    public static class CreateAccountRequest {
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
                return "Dtos.CreateAccountRequest.CreateAccountRequestBuilder(name=" + this.name + ", type=" + this.type
                        + ", externalAccountId=" + this.externalAccountId + ", currency=" + this.currency
                        + ", initialBalance=" + this.initialBalance + ", targetDate=" + this.targetDate
                        + ", goalAmount=" + this.goalAmount + ")";
            }
        }
    }

    public static class UpdateCardLimitRequest {
        @jakarta.validation.constraints.Min(value = 0, message = "Limit must be at least 0")
        private java.math.BigDecimal limit;

        public UpdateCardLimitRequest() {
        }

        public UpdateCardLimitRequest(java.math.BigDecimal limit) {
            this.limit = limit;
        }

        public java.math.BigDecimal getLimit() {
            return limit;
        }

        public void setLimit(java.math.BigDecimal limit) {
            this.limit = limit;
        }
    }
}
