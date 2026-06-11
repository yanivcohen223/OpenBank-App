package com.banking.exception;

import org.springframework.http.HttpStatus;

public class InvalidTransferException extends BusinessException {
    public InvalidTransferException(String message) {
        super(message, HttpStatus.BAD_REQUEST);
    }
}
