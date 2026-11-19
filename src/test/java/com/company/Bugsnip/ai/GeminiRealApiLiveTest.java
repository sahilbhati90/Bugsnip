package com.company.Bugsnip.ai;

import com.company.Bugsnip.ai.dto.AiPurpose;
import com.company.Bugsnip.ai.dto.AiRequest;
import com.company.Bugsnip.ai.dto.AiResponse;
import com.company.Bugsnip.ai.guard.AiUsageGuard;
import com.company.Bugsnip.ai.safety.PromptTemplateService;
import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.service.AiUsageLogService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.StringUtils;

import java.io.File;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@Slf4j
@ExtendWith(MockitoExtension.class)
class GeminiRealApiLiveTest {

    @Mock
    private AiUsageLogService usageLogService;

    private String apiKey;
    private GeminiTutorAiClient client;
    private PromptTemplateService templateService;

    @BeforeEach
    void setUp() {
        this.apiKey = resolveApiKey();

        // Skip test if real API key is absent or a placeholder
        Assumptions.assumeTrue(
                StringUtils.hasText(apiKey) &&
                !apiKey.equalsIgnoreCase("your_actual_api_key") &&
                !apiKey.contains("placeholder") &&
                apiKey.length() > 20,
                "Skipping live Gemini API integration test: GEMINI_API_KEY is not configured or is a placeholder"
        );

        AiProperties properties = new AiProperties();
        properties.getGemini().setApiKey(apiKey);
        properties.getGemini().setBaseUrl("https://generativelanguage.googleapis.com");
        properties.getGemini().setModel("gemini-3.5-flash-lite");
        properties.getGemini().setDefaultThinkingLevel("low");

        AiUsageGuard usageGuard = new AiUsageGuard(properties);
        ObjectMapper objectMapper = new ObjectMapper();

        client = new GeminiTutorAiClient(properties, usageGuard, usageLogService, objectMapper);
        client.init();

        templateService = new PromptTemplateService();
    }

    private String resolveApiKey() {
        // 1. JVM system properties (populated by BugsnipApplication.loadEnv() or -D)
        String key = cleanValue(System.getProperty("GEMINI_API_KEY"));
        if (StringUtils.hasText(key)) {
            return key;
        }

        // 2. Process environment
        key = cleanValue(System.getenv("GEMINI_API_KEY"));
        if (StringUtils.hasText(key)) {
            return key;
        }

        // 3. Line-by-line reading from root .env file
        File envFile = new File(".env");
        if (envFile.exists()) {
            try {
                List<String> lines = Files.readAllLines(envFile.toPath());
                for (String line : lines) {
                    String trimmed = line.trim();
                    if (trimmed.isEmpty() || trimmed.startsWith("#")) {
                        continue;
                    }
                    int eqIdx = trimmed.indexOf('=');
                    if (eqIdx > 0) {
                        String k = trimmed.substring(0, eqIdx).trim();
                        if ("GEMINI_API_KEY".equals(k)) {
                            return cleanValue(trimmed.substring(eqIdx + 1));
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        return null;
    }

    private String cleanValue(String val) {
        if (val == null) {
            return null;
        }
        String trimmed = val.trim();
        if ((trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
            (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
            trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
        }
        return trimmed;
    }

    @Test
    @DisplayName("Live test: execute PING 3 times against REAL Gemini API with structured schema and thinkingLevel low")
    void pingRealGeminiApiThreeTimes() {
        String prompt = templateService.render("ping", Map.of("message", "bugsnip-live-ping"));

        Map<String, Object> schema = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "status", Map.of("type", "STRING"),
                        "echo", Map.of("type", "STRING")
                ),
                "required", List.of("status", "echo")
        );

        for (int run = 1; run <= 3; run++) {
            AiRequest request = AiRequest.builder()
                    .userId(999L + run)
                    .purpose(AiPurpose.PING)
                    .systemInstruction("You are a lightweight connectivity health tester.")
                    .userMessage(prompt)
                    .responseSchema(schema)
                    .thinkingLevel("low")
                    .build();

            AiResponse response = client.generate(request);

            assertNotNull(response, "Response should not be null on run " + run);
            assertNotNull(response.getParsedJson(), "Parsed JSON schema output must not be null on run " + run);
            assertTrue(response.getParsedJson().containsKey("status"), "JSON must contain status on run " + run);
            assertTrue(response.getPromptTokens() > 0, "Prompt tokens must be > 0 on run " + run);
            assertTrue(response.getOutputTokens() > 0, "Output tokens must be > 0 on run " + run);
            assertTrue(response.getLatencyMs() > 0, "Latency must be > 0 on run " + run);

            // Log details (never logging the API key)
            System.out.printf("RUN %d RESULT: latencyMs=%d, model=%s, promptTokens=%d, outputTokens=%d, totalTokens=%d, finishReason=%s, parsedJson=%s, thinkingLevelAccepted=true%n",
                    run,
                    response.getLatencyMs(),
                    response.getModel(),
                    response.getPromptTokens(),
                    response.getOutputTokens(),
                    response.getTotalTokens(),
                    response.getFinishReason(),
                    response.getParsedJson()
            );
        }
    }
}
