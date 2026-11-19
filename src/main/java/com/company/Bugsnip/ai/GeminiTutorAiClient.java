package com.company.Bugsnip.ai;

import com.company.Bugsnip.ai.dto.AiLogStatus;
import com.company.Bugsnip.ai.dto.AiPurpose;
import com.company.Bugsnip.ai.dto.AiRequest;
import com.company.Bugsnip.ai.dto.AiResponse;
import com.company.Bugsnip.ai.guard.AiUsageGuard;
import com.company.Bugsnip.ai.resilience.SimpleCircuitBreaker;
import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.exception.AiBadResponseException;
import com.company.Bugsnip.exception.AiRateLimitedException;
import com.company.Bugsnip.exception.AiUnavailableException;
import com.company.Bugsnip.service.AiUsageLogService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.Duration;
import java.util.*;

/**
 * Concrete implementation of {@link TutorAiClient} for Google's Gemini REST API.
 * Uses generateContent endpoint with x-goog-api-key header authentication.
 *
 * CRITICAL LOGGING & SECURITY RULES:
 * - NEVER log the API key, prompts, learner text, or model output.
 * - Log only ids, purpose, status, latency, token counts.
 * - The API key must never appear in exception messages.
 */
@Slf4j
@Service
public class GeminiTutorAiClient implements TutorAiClient {

    private static final String API_KEY_HEADER = "x-goog-api-key";

    private final AiProperties properties;
    private final AiUsageGuard usageGuard;
    private final AiUsageLogService usageLogService;
    private final ObjectMapper objectMapper;
    private SimpleCircuitBreaker circuitBreaker;
    private RestClient restClient;

    public GeminiTutorAiClient(AiProperties properties,
                               AiUsageGuard usageGuard,
                               AiUsageLogService usageLogService,
                               ObjectMapper objectMapper) {
        this.properties = properties;
        this.usageGuard = usageGuard;
        this.usageLogService = usageLogService;
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
    }

    @PostConstruct
    public void init() {
        // Initialize Circuit Breaker
        AiProperties.CircuitBreakerProperties cbProps = properties.getCircuitBreaker();
        this.circuitBreaker = new SimpleCircuitBreaker(
                cbProps.getFailureThreshold(),
                cbProps.getCooldownDurationMs()
        );

        // Check for missing key or disabled state
        if (!isAiConfigured()) {
            log.warn("[GeminiTutorAiClient] Gemini API key is missing or AI is disabled. " +
                     "AI infrastructure is running in DISABLED mode; calls will fail with AI_UNAVAILABLE.");
        }

        // Build RestClient
        if (this.restClient == null) {
            this.restClient = buildRestClient();
        }
    }

    /**
     * Set restClient directly (useful for mock server unit tests).
     */
    public void setRestClient(RestClient restClient) {
        this.restClient = restClient;
    }

    /**
     * Set circuitBreaker directly (useful for testing custom breaker conditions).
     */
    public void setCircuitBreaker(SimpleCircuitBreaker circuitBreaker) {
        this.circuitBreaker = circuitBreaker;
    }

    public SimpleCircuitBreaker getCircuitBreaker() {
        return circuitBreaker;
    }

    public boolean isAiConfigured() {
        return properties.isEnabled() && StringUtils.hasText(getSanitizedApiKey());
    }

    public String getSanitizedApiKey() {
        String key = properties.getGemini() != null ? properties.getGemini().getApiKey() : null;
        if (key == null) {
            return "";
        }
        String trimmed = key.trim();
        if ((trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
            (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
            trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
        }
        return trimmed;
    }

    @Override
    public AiResponse generate(AiRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("AiRequest cannot be null");
        }

        long startTime = System.currentTimeMillis();
        AiPurpose purpose = request.getPurpose() != null ? request.getPurpose() : AiPurpose.PING;
        String model = properties.getGemini().getModel();

        // 1. Check if AI is enabled and API key is configured
        if (!isAiConfigured()) {
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.DISABLED, "AI_UNAVAILABLE");
            throw new AiUnavailableException("AI service is currently disabled or Gemini API key is missing.");
        }

        // 2. Check Circuit Breaker
        if (circuitBreaker != null && !circuitBreaker.allowRequest()) {
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.CIRCUIT_OPEN, "CIRCUIT_OPEN");
            throw new AiUnavailableException("Circuit breaker is OPEN. Gemini service is cooling down.");
        }

        // 3. Acquire in-flight lock and check rate limits
        usageGuard.acquireInFlight(request.getUserId());
        try {
            usageGuard.checkRateLimit(request.getUserId());

            // 4. Execute with resilience (retries, timeouts, backoff)
            AiResponse response = executeWithResilience(request, startTime);

            // 5. If JSON schema was requested, validate output and repair retry if needed
            if (request.getResponseSchema() != null && !request.getResponseSchema().isEmpty()) {
                response = validateOrRepairJson(request, response, startTime);
            }

            // 6. Record success metrics
            long totalLatency = System.currentTimeMillis() - startTime;
            response.setLatencyMs(totalLatency);

            if (circuitBreaker != null) {
                circuitBreaker.recordSuccess();
            }
            usageGuard.recordTokenUsage(request.getUserId(), response.getTotalTokens());
            recordUsageLog(request, model, response.getPromptTokens(), response.getOutputTokens(),
                    totalLatency, AiLogStatus.OK, null);

            log.info("[GeminiTutorAiClient] AI call succeeded for userId={} purpose={} latency={}ms tokens={}+{}",
                    request.getUserId(), purpose, totalLatency, response.getPromptTokens(), response.getOutputTokens());

            return response;

        } catch (AiRateLimitedException ex) {
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.RATE_LIMITED, "AI_RATE_LIMITED");
            throw ex;
        } catch (AiBadResponseException ex) {
            if (circuitBreaker != null) {
                circuitBreaker.recordFailure();
            }
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.BAD_RESPONSE, "AI_BAD_RESPONSE");
            throw ex;
        } catch (AiUnavailableException ex) {
            if (circuitBreaker != null) {
                circuitBreaker.recordFailure();
            }
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.ERROR, "AI_UNAVAILABLE");
            throw ex;
        } catch (Exception ex) {
            if (circuitBreaker != null) {
                circuitBreaker.recordFailure();
            }
            recordUsageLog(request, model, 0, 0, System.currentTimeMillis() - startTime,
                    AiLogStatus.ERROR, "UNEXPECTED_ERROR");
            throw new AiUnavailableException("Failed to generate AI response: " + ex.getClass().getSimpleName(), ex);
        } finally {
            usageGuard.releaseInFlight(request.getUserId());
        }
    }

    private AiResponse executeWithResilience(AiRequest request, long initialStartTime) {
        int maxAttempts = 2; // 1 original + 1 retry on eligible errors
        long totalBudgetMs = properties.getGemini().getTotalTimeoutBudgetMs();
        AiProperties.GeminiProperties geminiProps = properties.getGemini();

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            long attemptStart = System.currentTimeMillis();
            try {
                return callGeminiApi(request);
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                long elapsed = System.currentTimeMillis() - initialStartTime;
                HttpHeaders headers = ex.getResponseHeaders();
                String retryAfter = headers != null ? headers.getFirst(HttpHeaders.RETRY_AFTER) : null;

                // 429 (Rate limit) or 5xx (Server error) are eligible for 1 retry
                boolean isEligible = (status == 429 || status >= 500);

                if (isEligible && attempt < maxAttempts && canRetryWithinBudget(elapsed, 1000L, totalBudgetMs)) {
                    log.warn("[GeminiTutorAiClient] Received HTTP {} on attempt {}/{}. Backing off...",
                            status, attempt, maxAttempts);
                    sleepWithBackoff(1000L, retryAfter);
                    continue;
                }

                String responseDetail = redactApiKey(ex.getResponseBodyAsString());
                if (status == 429) {
                    int secondsRemaining = parseRetryAfterSeconds(retryAfter);
                    throw new AiRateLimitedException(
                            "Gemini API rate limit reached. Please wait " + secondsRemaining + " seconds. " + responseDetail,
                            secondsRemaining
                    );
                } else if (status >= 500) {
                    throw new AiUnavailableException("Gemini service encountered server error (HTTP " + status + "): " + responseDetail, ex);
                } else {
                    // 4xx other than 429 (e.g. 400, 401, 403): do NOT retry
                    throw new AiUnavailableException("Gemini API error (HTTP " + status + "): " + responseDetail, ex);
                }
            } catch (RestClientException ex) {
                // Network timeout or connection drop -> eligible for retry
                long elapsed = System.currentTimeMillis() - initialStartTime;
                log.warn("[GeminiTutorAiClient] Network/Timeout error on attempt {}/{} (elapsed={}ms)",
                        attempt, maxAttempts, elapsed);
                if (attempt < maxAttempts && canRetryWithinBudget(elapsed, 1000L, totalBudgetMs)) {
                    sleepWithBackoff(1000L, null);
                    continue;
                }
                recordUsageLog(request, geminiProps.getModel(), 0, 0, elapsed,
                        AiLogStatus.TIMEOUT, "TIMEOUT");
                throw new AiUnavailableException("Gemini service timed out or connection failed", ex);
            }
        }

        throw new AiUnavailableException("Failed to communicate with Gemini API within retry budget");
    }

    private AiResponse callGeminiApi(AiRequest request) {
        AiProperties.GeminiProperties geminiProps = properties.getGemini();
        String model = geminiProps.getModel();
        Map<String, Object> payload = buildPayload(request, geminiProps);

        ResponseEntity<String> responseEntity = restClient.post()
                .uri("/v1beta/models/{model}:generateContent", model)
                .header(API_KEY_HEADER, getSanitizedApiKey())
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toEntity(String.class);

        return parseGeminiResponse(responseEntity.getBody(), model);
    }

    private Map<String, Object> buildPayload(AiRequest request, AiProperties.GeminiProperties geminiProps) {
        Map<String, Object> payload = new LinkedHashMap<>();

        // System Instruction
        if (StringUtils.hasText(request.getSystemInstruction())) {
            payload.put("systemInstruction", Map.of(
                    "parts", List.of(Map.of("text", request.getSystemInstruction()))
            ));
        }

        // Contents (User prompt)
        payload.put("contents", List.of(
                Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", request.getUserMessage()))
                )
        ));

        // Generation Config
        Map<String, Object> generationConfig = new LinkedHashMap<>();
        double temp = request.getTemperature() != null ? request.getTemperature() : geminiProps.getDefaultTemperature();
        generationConfig.put("temperature", temp);

        int maxTokens = request.getMaxOutputTokens() != null ? request.getMaxOutputTokens() : geminiProps.getMaxOutputTokensCap();
        generationConfig.put("maxOutputTokens", maxTokens);

        String thinkingLevel = request.getThinkingLevel() != null ? request.getThinkingLevel() : geminiProps.getDefaultThinkingLevel();
        if (StringUtils.hasText(thinkingLevel)) {
            generationConfig.put("thinkingConfig", Map.of("thinkingLevel", thinkingLevel));
        }

        // Structured output JSON schema mode
        if (request.getResponseSchema() != null && !request.getResponseSchema().isEmpty()) {
            generationConfig.put("responseMimeType", "application/json");
            generationConfig.put("responseSchema", request.getResponseSchema());
        }

        payload.put("generationConfig", generationConfig);
        return payload;
    }

    private AiResponse parseGeminiResponse(String responseBody, String model) {
        if (!StringUtils.hasText(responseBody)) {
            throw new AiBadResponseException("Empty response body received from Gemini API");
        }

        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode candidates = root.path("candidates");

            String text = "";
            String finishReason = "UNKNOWN";

            if (candidates.isArray() && !candidates.isEmpty()) {
                JsonNode firstCandidate = candidates.get(0);
                finishReason = firstCandidate.path("finishReason").asText("UNKNOWN");
                JsonNode parts = firstCandidate.path("content").path("parts");
                if (parts.isArray() && !parts.isEmpty()) {
                    text = parts.get(0).path("text").asText("");
                }
            }

            JsonNode usageMetadata = root.path("usageMetadata");
            int promptTokens = usageMetadata.path("promptTokenCount").asInt(0);
            int outputTokens = usageMetadata.path("candidatesTokenCount").asInt(0);
            int totalTokens = usageMetadata.path("totalTokenCount").asInt(promptTokens + outputTokens);

            return AiResponse.builder()
                    .text(text)
                    .promptTokens(promptTokens)
                    .outputTokens(outputTokens)
                    .totalTokens(totalTokens)
                    .model(model)
                    .finishReason(finishReason)
                    .build();

        } catch (AiBadResponseException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new AiBadResponseException("Failed to parse Gemini API response payload", ex);
        }
    }

    private AiResponse validateOrRepairJson(AiRequest request, AiResponse originalResponse, long startTime) {
        Map<String, Object> parsed = tryParseAndValidateJson(originalResponse.getText(), request.getResponseSchema());
        if (parsed != null) {
            originalResponse.setParsedJson(parsed);
            return originalResponse;
        }

        // Invalid JSON: attempt one repair retry
        log.warn("[GeminiTutorAiClient] Returned text did not conform to schema. Initiating repair retry...");
        AiRequest repairRequest = AiRequest.builder()
                .purpose(request.getPurpose())
                .userId(request.getUserId())
                .lessonSlug(request.getLessonSlug())
                .nodeId(request.getNodeId())
                .systemInstruction(request.getSystemInstruction())
                .userMessage(request.getUserMessage() +
                        "\n\nIMPORTANT: Your previous output was not valid JSON conforming to the schema. " +
                        "Output ONLY valid JSON matching the schema strictly.")
                .responseSchema(request.getResponseSchema())
                .temperature(0.0) // Low temperature for deterministic adherence
                .thinkingLevel(request.getThinkingLevel())
                .maxOutputTokens(request.getMaxOutputTokens())
                .build();

        AiResponse retryResponse = executeWithResilience(repairRequest, startTime);
        Map<String, Object> retryParsed = tryParseAndValidateJson(retryResponse.getText(), request.getResponseSchema());
        if (retryParsed != null) {
            retryResponse.setParsedJson(retryParsed);
            // Combine token usages
            retryResponse.setPromptTokens(originalResponse.getPromptTokens() + retryResponse.getPromptTokens());
            retryResponse.setOutputTokens(originalResponse.getOutputTokens() + retryResponse.getOutputTokens());
            retryResponse.setTotalTokens(retryResponse.getPromptTokens() + retryResponse.getOutputTokens());
            return retryResponse;
        }

        throw new AiBadResponseException("Model output failed schema validation after repair retry.");
    }

    private Map<String, Object> tryParseAndValidateJson(String text, Map<String, Object> schema) {
        if (!StringUtils.hasText(text)) {
            return null;
        }

        String cleaned = text.trim();
        // Remove markdown code fence if present
        if (cleaned.startsWith("```json")) {
            cleaned = cleaned.substring(7);
        } else if (cleaned.startsWith("```")) {
            cleaned = cleaned.substring(3);
        }
        if (cleaned.endsWith("```")) {
            cleaned = cleaned.substring(0, cleaned.length() - 3);
        }
        cleaned = cleaned.trim();

        try {
            Map<String, Object> parsed = objectMapper.readValue(cleaned, new TypeReference<Map<String, Object>>() {});
            if (parsed == null) {
                return null;
            }

            // Validate required fields if specified in schema
            if (schema != null && schema.containsKey("required")) {
                Object reqObj = schema.get("required");
                if (reqObj instanceof Collection<?> requiredFields) {
                    for (Object field : requiredFields) {
                        String fieldName = String.valueOf(field);
                        if (!parsed.containsKey(fieldName) || parsed.get(fieldName) == null) {
                            log.warn("[GeminiTutorAiClient] JSON response missing required field: '{}'", fieldName);
                            return null;
                        }
                    }
                }
            }

            return parsed;
        } catch (Exception e) {
            log.warn("[GeminiTutorAiClient] JSON parse failed: {}", e.getMessage());
            return null;
        }
    }

    private boolean canRetryWithinBudget(long elapsedMs, long estimatedWaitMs, long totalBudgetMs) {
        return (elapsedMs + estimatedWaitMs) < totalBudgetMs;
    }

    private void sleepWithBackoff(long baseDelayMs, String retryAfterHeader) {
        long waitMs = baseDelayMs;
        if (StringUtils.hasText(retryAfterHeader)) {
            try {
                waitMs = Long.parseLong(retryAfterHeader.trim()) * 1000L;
            } catch (NumberFormatException ignored) {}
        } else {
            // Exponential backoff plus jitter (100ms - 300ms)
            long jitter = 100L + (long) (Math.random() * 200L);
            waitMs += jitter;
        }

        try {
            if (waitMs > 0) {
                Thread.sleep(waitMs);
            }
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    private int parseRetryAfterSeconds(String retryAfterHeader) {
        if (StringUtils.hasText(retryAfterHeader)) {
            try {
                return Math.max(1, Integer.parseInt(retryAfterHeader.trim()));
            } catch (NumberFormatException ignored) {}
        }
        return 60; // Default fallback wait
    }

    private String redactApiKey(String text) {
        if (!StringUtils.hasText(text)) {
            return "";
        }
        String key = getSanitizedApiKey();
        if (StringUtils.hasText(key) && key.length() > 4) {
            text = text.replace(key, "[REDACTED_API_KEY]");
        }
        return text;
    }

    private void recordUsageLog(AiRequest request,
                                String model,
                                int promptTokens,
                                int outputTokens,
                                long latencyMs,
                                AiLogStatus status,
                                String errorCode) {
        try {
            usageLogService.recordUsage(
                    request != null ? request.getUserId() : null,
                    request != null ? request.getPurpose() : AiPurpose.PING,
                    request != null ? request.getLessonSlug() : null,
                    request != null ? request.getNodeId() : null,
                    model,
                    promptTokens,
                    outputTokens,
                    latencyMs,
                    status,
                    errorCode
            );
        } catch (Exception e) {
            log.error("[GeminiTutorAiClient] Failed to persist AI usage log: {}", e.getMessage());
        }
    }

    private RestClient buildRestClient() {
        AiProperties.GeminiProperties geminiProps = properties.getGemini();
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(geminiProps.getConnectTimeoutMs()));
        factory.setReadTimeout(Duration.ofMillis(geminiProps.getReadTimeoutMs()));

        return RestClient.builder()
                .baseUrl(geminiProps.getBaseUrl())
                .requestFactory(factory)
                .build();
    }
}
