package com.company.Bugsnip.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "ai")
public class AiProperties {

    /**
     * Whether AI features are globally enabled.
     */
    private boolean enabled = true;

    /**
     * Gemini API settings.
     */
    private GeminiProperties gemini = new GeminiProperties();

    /**
     * Rate limiting and token usage guard settings.
     */
    private UsageGuardProperties guard = new UsageGuardProperties();

    /**
     * Prompt safety and sanitization settings.
     */
    private PromptSafetyProperties safety = new PromptSafetyProperties();

    /**
     * Circuit breaker settings.
     */
    private CircuitBreakerProperties circuitBreaker = new CircuitBreakerProperties();

    @Data
    public static class GeminiProperties {
        private String apiKey = "";
        private String model = "gemini-3.5-flash-lite";
        private String baseUrl = "https://generativelanguage.googleapis.com";
        private int connectTimeoutMs = 3000;
        private int readTimeoutMs = 20000;
        private double defaultTemperature = 0.1;
        private String defaultThinkingLevel = "low";
        private int maxOutputTokensCap = 2048;
        private int totalTimeoutBudgetMs = 25000;
    }

    @Data
    public static class UsageGuardProperties {
        private int perMinuteLimit = 10;
        private int perDayLimit = 100;
        private int tokensPerUserPerDayLimit = 50000;
        private int globalDailyTokenCap = 500000;
    }

    @Data
    public static class PromptSafetyProperties {
        private int maxLearnerTextLength = 2000;
    }

    @Data
    public static class CircuitBreakerProperties {
        private int failureThreshold = 5;
        private long cooldownDurationMs = 60000L;
    }
}
