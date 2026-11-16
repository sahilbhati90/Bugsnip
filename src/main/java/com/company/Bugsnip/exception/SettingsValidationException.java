package com.company.Bugsnip.exception;

import lombok.Getter;

import java.util.Collections;
import java.util.Map;

@Getter
public class SettingsValidationException extends RuntimeException {

    private final Map<String, String> errors;

    public SettingsValidationException(Map<String, String> errors) {
        super("Validation failed");
        this.errors = errors != null ? Collections.unmodifiableMap(errors) : Collections.emptyMap();
    }

    public SettingsValidationException(String field, String error) {
        super("Validation failed");
        this.errors = Collections.singletonMap(field, error);
    }
}
