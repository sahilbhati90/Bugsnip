package com.company.Bugsnip.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
public class AiRateLimitedException extends RuntimeException {

    private final int secondsRemaining;

    public AiRateLimitedException(String message, int secondsRemaining) {
        super(message);
        this.secondsRemaining = secondsRemaining;
    }

    public int getSecondsRemaining() {
        return secondsRemaining;
    }
}
