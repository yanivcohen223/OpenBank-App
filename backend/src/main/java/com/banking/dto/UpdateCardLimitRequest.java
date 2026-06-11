package com.banking.dto;

public class UpdateCardLimitRequest {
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
