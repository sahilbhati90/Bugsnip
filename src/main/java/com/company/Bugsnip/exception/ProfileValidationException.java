package com.company.Bugsnip.exception;

import lombok.Getter;

import java.util.Collections;
import java.util.Map;

@Getter
public class ProfileValidationException extends RuntimeException {

    private final Map<String, String> errors;

    public ProfileValidationException(Map<String, String> errors) {
        super("Validation failed");
        this.errors = errors != null ? Collections.unmodifiableMap(errors) : Collections.emptyMap();
    }
}

