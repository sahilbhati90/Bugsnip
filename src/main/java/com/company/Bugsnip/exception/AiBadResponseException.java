package com.company.Bugsnip.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.BAD_GATEWAY)
public class AiBadResponseException extends RuntimeException {

    public AiBadResponseException(String message) {
        super(message);
    }

    public AiBadResponseException(String message, Throwable cause) {
        super(message, cause);
    }
}
