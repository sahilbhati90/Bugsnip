package com.company.Bugsnip.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;

@Data
@Configuration
@ConfigurationProperties(prefix = "judge0")
public class Judge0Properties {

    /**
     * Base URL for the Judge0 API.
     * e.g., https://ce.judge0.com or http://localhost:2358 or https://judge0-ce.p.rapidapi.com
     */
    private String baseUrl = "https://ce.judge0.com";

    /**
     * API Key for RapidAPI or self-hosted Judge0 instance.
     */
    private String apiKey = "";

    /**
     * RapidAPI host header (required when using RapidAPI).
     */
    private String apiHost = "ce.judge0.com";

    /**
     * Auth token for self-hosted Judge0 CE (optional).
     */
    private String authToken = "";

    /**
     * Max polling timeout in seconds for execution completion.
     */
    private int pollTimeoutSeconds = 15;

    /**
     * Polling interval in milliseconds.
     */
    private int pollIntervalMs = 500;

    /**
     * Language mapping from canonical language key to Judge0 language ID.
     */
    private Map<String, Integer> languages = new HashMap<>() {{
        put("python", 71);      // Python 3 (default: Python 3.8.1)
        put("java", 62);        // Java (default: OpenJDK 13.0.1)
        put("cpp", 54);         // C++ (default: GCC 9.2.0)
        put("javascript", 63);  // JavaScript (default: Node.js 12.14.0)
    }};
}

