package com.company.Bugsnip.exception;

import org.springframework.http.HttpStatus;

public class VerificationCodeException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;
    private final Integer secondsRemaining;

    public VerificationCodeException(String message) {
        this(message, HttpStatus.BAD_REQUEST, "INVALID_CODE", null);
    }

    public VerificationCodeException(String message, HttpStatus status, String errorCode) {
        this(message, status, errorCode, null);
    }

    public VerificationCodeException(String message, HttpStatus status, String errorCode, Integer secondsRemaining) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
        this.secondsRemaining = secondsRemaining;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public Integer getSecondsRemaining() {
        return secondsRemaining;
    }
}
