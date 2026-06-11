package com.banking.exception;

import org.springframework.http.HttpStatus;

/**
 * Base class for expected business-rule failures. These are not server errors:
 * each one maps to a meaningful HTTP status instead of a generic 500.
 */
public abstract class BusinessException extends RuntimeException {

    private final HttpStatus status;

    protected BusinessException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
