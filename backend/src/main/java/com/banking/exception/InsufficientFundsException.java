package com.banking.exception;

import org.springframework.http.HttpStatus;

public class InsufficientFundsException extends BusinessException {
    public InsufficientFundsException() {
        super("Insufficient funds", HttpStatus.UNPROCESSABLE_ENTITY);
    }
}
