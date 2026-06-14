package com.banking.dto;

public class CreateCardRequest {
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
            return "CreateCardRequest.CreateCardRequestBuilder(cardType=" + this.cardType + ")";
        }
    }
}
