package com.company.Bugsnip.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class Judge0UnavailableException extends RuntimeException {

    public Judge0UnavailableException(String message) {
        super(message);
    }

    public Judge0UnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}

