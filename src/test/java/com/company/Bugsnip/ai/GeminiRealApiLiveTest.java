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
import java.io.FileInputStream;
import java.util.List;
import java.util.Map;
import java.util.Properties;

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

        AiUsageGuard usageGuard = new AiUsageGuard(properties);
        ObjectMapper objectMapper = new ObjectMapper();

        client = new GeminiTutorAiClient(properties, usageGuard, usageLogService, objectMapper);
        client.init();

        templateService = new PromptTemplateService();
    }

    private String resolveApiKey() {
        // 1. Try process environment
        String key = System.getenv("GEMINI_API_KEY");
        if (StringUtils.hasText(key)) {
            return key.trim();
        }

        // 2. Try root .env file
        File envFile = new File(".env");
        if (envFile.exists()) {
            try (FileInputStream fis = new FileInputStream(envFile)) {
                Properties envProps = new Properties();
                envProps.load(fis);
                key = envProps.getProperty("GEMINI_API_KEY");
                if (StringUtils.hasText(key)) {
                    return key.trim();
                }
            } catch (Exception ignored) {}
        }

        return null;
    }

    @Test
    @DisplayName("Live test: execute PING against REAL Gemini API with structured schema")
    void pingRealGeminiApi() {
        String prompt = templateService.render("ping", Map.of("message", "bugsnip-live-ping"));

        Map<String, Object> schema = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "status", Map.of("type", "STRING"),
                        "echo", Map.of("type", "STRING")
                ),
                "required", List.of("status", "echo")
        );

        AiRequest request = AiRequest.builder()
                .userId(999L)
                .purpose(AiPurpose.PING)
                .systemInstruction("You are a lightweight connectivity health tester.")
                .userMessage(prompt)
                .responseSchema(schema)
                .build();

        AiResponse response = client.generate(request);

        assertNotNull(response, "Response should not be null");
        assertNotNull(response.getParsedJson(), "Parsed JSON schema output must not be null");
        assertTrue(response.getParsedJson().containsKey("status"));
        assertTrue(response.getPromptTokens() > 0, "Prompt tokens must be > 0");
        assertTrue(response.getOutputTokens() > 0, "Output tokens must be > 0");
        assertTrue(response.getLatencyMs() > 0, "Latency must be > 0");

        log.info("[RealGeminiSmokeTest] Succeeded - Model: {}, Latency: {} ms, PromptTokens: {}, OutputTokens: {}, TotalTokens: {}",
                response.getModel(), response.getLatencyMs(), response.getPromptTokens(),
                response.getOutputTokens(), response.getTotalTokens());
    }
}
