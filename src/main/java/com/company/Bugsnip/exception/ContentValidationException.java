package com.company.Bugsnip.exception;

public class ContentValidationException extends RuntimeException {
    public ContentValidationException(String message) {
        super(message);
    }

    public ContentValidationException(String message, Throwable cause) {
        super(message, cause);
    }
}
