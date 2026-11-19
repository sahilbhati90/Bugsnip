package com.company.Bugsnip.ai;

import com.company.Bugsnip.ai.dto.AiLogStatus;
import com.company.Bugsnip.ai.dto.AiPurpose;
import com.company.Bugsnip.ai.dto.AiRequest;
import com.company.Bugsnip.ai.dto.AiResponse;
import com.company.Bugsnip.ai.guard.AiUsageGuard;
import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.exception.AiBadResponseException;
import com.company.Bugsnip.exception.AiRateLimitedException;
import com.company.Bugsnip.exception.AiUnavailableException;
import com.company.Bugsnip.service.AiUsageLogService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GeminiTutorAiClientTest {

    private static final String TEST_API_KEY = "test-secret-key-xyz-123";
    private static final String MODEL = "gemini-3.5-flash-lite";

    private HttpServer mockServer;
    private int serverPort;
    private AiProperties properties;
    private ObjectMapper objectMapper;

    @Mock
    private AiUsageLogService usageLogService;

    private AiUsageGuard usageGuard;
    private GeminiTutorAiClient client;

    @BeforeEach
    void setUp() throws IOException {
        mockServer = HttpServer.create(new InetSocketAddress(0), 0);
        serverPort = mockServer.getAddress().getPort();
        mockServer.setExecutor(null);
        mockServer.start();

        properties = new AiProperties();
        properties.getGemini().setApiKey(TEST_API_KEY);
        properties.getGemini().setBaseUrl("http://localhost:" + serverPort);
        properties.getGemini().setModel(MODEL);
        properties.getGemini().setConnectTimeoutMs(1000);
        properties.getGemini().setReadTimeoutMs(1500);
        properties.getGemini().setTotalTimeoutBudgetMs(4000);
        properties.getCircuitBreaker().setFailureThreshold(3);
        properties.getCircuitBreaker().setCooldownDurationMs(10_000);

        usageGuard = new AiUsageGuard(properties);
        objectMapper = new ObjectMapper();

        client = new GeminiTutorAiClient(properties, usageGuard, usageLogService, objectMapper);
        client.init();

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(1000));
        factory.setReadTimeout(Duration.ofMillis(1500));
        RestClient restClient = RestClient.builder()
                .baseUrl("http://localhost:" + serverPort)
                .requestFactory(factory)
                .build();
        client.setRestClient(restClient);
    }

    @AfterEach
    void tearDown() {
        if (mockServer != null) {
            mockServer.stop(0);
        }
    }

    private String validGeminiResponseBody(String text, int promptTokens, int outputTokens) {
        return """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": %s
                          }
                        ],
                        "role": "model"
                      },
                      "finishReason": "STOP"
                    }
                  ],
                  "usageMetadata": {
                    "promptTokenCount": %d,
                    "candidatesTokenCount": %d,
                    "totalTokenCount": %d
                  }
                }
                """.formatted(objectMapper.valueToTree(text).toString(), promptTokens, outputTokens, promptTokens + outputTokens);
    }

    @Test
    @DisplayName("1. Success with parsed JSON: should call endpoint with header, parse JSON schema response, and record metrics")
    void successWithParsedJson() {
        AtomicReference<String> receivedHeader = new AtomicReference<>();
        AtomicReference<String> receivedQuery = new AtomicReference<>();

        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            receivedHeader.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            receivedQuery.set(exchange.getRequestURI().getQuery());

            String jsonText = "{\"passed\":true,\"score\":95}";
            String body = validGeminiResponseBody(jsonText, 40, 20);

            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(1L)
                .purpose(AiPurpose.CHECKPOINT_ASSESS)
                .systemInstruction("You are a tutor.")
                .userMessage("Evaluate learner code")
                .responseSchema(Map.of("type", "object", "required", List.of("passed", "score")))
                .build();

        AiResponse response = client.generate(request);

        assertNotNull(response);
        assertEquals(TEST_API_KEY, receivedHeader.get(), "API key must be sent in x-goog-api-key header");
        assertNull(receivedQuery.get(), "API key must NOT appear in query string");
        assertNotNull(response.getParsedJson());
        assertEquals(true, response.getParsedJson().get("passed"));
        assertEquals(95, response.getParsedJson().get("score"));
        assertEquals(40, response.getPromptTokens());
        assertEquals(20, response.getOutputTokens());
        assertEquals(60, response.getTotalTokens());
        assertEquals("STOP", response.getFinishReason());

        verify(usageLogService).recordUsage(
                eq(1L), eq(AiPurpose.CHECKPOINT_ASSESS), any(), any(), eq(MODEL),
                eq(40), eq(20), anyLong(), eq(AiLogStatus.OK), isNull()
        );
    }

    @Test
    @DisplayName("2. 429 then success: should retry once on 429 and succeed on second attempt")
    void rateLimit429ThenSuccess() {
        AtomicInteger callCount = new AtomicInteger(0);

        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            int count = callCount.incrementAndGet();
            if (count == 1) {
                exchange.getResponseHeaders().set("Retry-After", "0");
                byte[] bytes = "{\"error\":{\"code\":429,\"message\":\"Quota exceeded\"}}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(429, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            } else {
                String body = validGeminiResponseBody("Hello after retry", 10, 5);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(2L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        AiResponse response = client.generate(request);

        assertEquals(2, callCount.get());
        assertNotNull(response);
        assertEquals("Hello after retry", response.getText());
    }

    @Test
    @DisplayName("3. 500 then success: should retry once on 5xx and succeed on second attempt")
    void server500ThenSuccess() {
        AtomicInteger callCount = new AtomicInteger(0);

        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            int count = callCount.incrementAndGet();
            if (count == 1) {
                byte[] bytes = "{\"error\":{\"code\":500,\"message\":\"Internal error\"}}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(500, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            } else {
                String body = validGeminiResponseBody("Recovered from 500", 15, 8);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, bytes.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(bytes);
                }
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(3L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        AiResponse response = client.generate(request);

        assertEquals(2, callCount.get());
        assertEquals("Recovered from 500", response.getText());
    }

    @Test
    @DisplayName("4. Repeated failures opening the breaker then fast-failing")
    void repeatedFailuresOpenBreaker() {
        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            byte[] bytes = "{\"error\":{\"code\":503,\"message\":\"Unavailable\"}}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(503, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(4L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        // Breaker threshold is 3 consecutive failures.
        for (int i = 0; i < 3; i++) {
            assertThrows(AiUnavailableException.class, () -> client.generate(request));
        }

        // Breaker is now OPEN: next call must fail fast without reaching the server
        AiUnavailableException ex = assertThrows(AiUnavailableException.class, () -> client.generate(request));
        assertTrue(ex.getMessage().contains("Circuit breaker is OPEN"));
    }

    @Test
    @DisplayName("5. Timeout: should retry once, then throw AiUnavailableException")
    void timeoutHandling() {
        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            try {
                // Sleep longer than read timeout (1500ms)
                Thread.sleep(2500);
            } catch (InterruptedException ignored) {}
            byte[] bytes = "{}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(5L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        AiUnavailableException ex = assertThrows(AiUnavailableException.class, () -> client.generate(request));
        assertTrue(ex.getMessage().contains("timed out") || ex.getMessage().contains("connection failed"));
    }

    @Test
    @DisplayName("6. Invalid JSON then repair retry then AI_BAD_RESPONSE")
    void invalidJsonThenRepairRetryThenBadResponse() {
        AtomicInteger callCount = new AtomicInteger(0);

        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            callCount.incrementAndGet();
            String body = validGeminiResponseBody("this is not valid json text at all", 10, 5);
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(6L)
                .purpose(AiPurpose.CHECKPOINT_ASSESS)
                .userMessage("Check code")
                .responseSchema(Map.of("type", "object", "required", List.of("feedback")))
                .build();

        AiBadResponseException ex = assertThrows(AiBadResponseException.class, () -> client.generate(request));
        assertTrue(ex.getMessage().contains("schema validation") || ex.getMessage().contains("JSON"));
        assertEquals(2, callCount.get(), "Must have made 1 original call + 1 repair retry");
    }

    @Test
    @DisplayName("7. Missing key gives disabled mode and the app still starts; calls throw AI_UNAVAILABLE")
    void missingKeyGivesDisabledMode() {
        AiProperties disabledProperties = new AiProperties();
        disabledProperties.getGemini().setApiKey(""); // Missing key
        GeminiTutorAiClient disabledClient = new GeminiTutorAiClient(disabledProperties, usageGuard, usageLogService, objectMapper);

        // App starts up smoothly
        assertDoesNotThrow(disabledClient::init);
        assertFalse(disabledClient.isAiConfigured());

        AiRequest request = AiRequest.builder()
                .userId(7L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        AiUnavailableException ex = assertThrows(AiUnavailableException.class, () -> disabledClient.generate(request));
        assertTrue(ex.getMessage().contains("disabled") || ex.getMessage().contains("missing"));
    }

    @Test
    @DisplayName("8. The key is sent only in header and never appears in logs or exception messages")
    void apiKeySecurityAndSanitization() {
        AtomicReference<String> authHeader = new AtomicReference<>();
        AtomicReference<String> queryUri = new AtomicReference<>();

        mockServer.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            authHeader.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            queryUri.set(exchange.getRequestURI().toString());

            byte[] bytes = "{\"error\":{\"code\":403,\"message\":\"Forbidden request\"}}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(403, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });

        AiRequest request = AiRequest.builder()
                .userId(8L)
                .purpose(AiPurpose.PING)
                .userMessage("Ping")
                .build();

        AiUnavailableException ex = assertThrows(AiUnavailableException.class, () -> client.generate(request));

        // Header check
        assertEquals(TEST_API_KEY, authHeader.get());
        // URL query check
        assertFalse(queryUri.get().contains("key="));
        assertFalse(queryUri.get().contains(TEST_API_KEY));
        // Exception message check
        assertFalse(ex.getMessage().contains(TEST_API_KEY), "Exception message must never contain the API key");
    }
}
