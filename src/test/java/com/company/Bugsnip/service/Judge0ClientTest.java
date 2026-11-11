package com.company.Bugsnip.service;

import com.company.Bugsnip.config.Judge0Properties;
import com.company.Bugsnip.dto.judge0.Judge0SubmissionRequest;
import com.company.Bugsnip.dto.judge0.Judge0SubmissionResponse;
import com.company.Bugsnip.exception.InvalidLanguageException;
import com.company.Bugsnip.exception.Judge0UnavailableException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class Judge0ClientTest {

    @Mock
    private RestTemplate restTemplate;

    private Judge0Properties properties;
    private ObjectMapper objectMapper;
    private Judge0Client judge0Client;

    @BeforeEach
    void setUp() {
        properties = new Judge0Properties();
        properties.setBaseUrl("https://judge0-ce.p.rapidapi.com");
        properties.setApiKey("test-api-key");
        properties.setApiHost("judge0-ce.p.rapidapi.com");
        properties.setPollTimeoutSeconds(5);
        properties.setPollIntervalMs(50);

        judge0Client = new Judge0Client(properties);
        judge0Client.setRestTemplate(restTemplate);
    }

    @Test
    @DisplayName("Should resolve known language IDs correctly")
    void testResolveLanguageIds() {
        assertEquals(71, judge0Client.getLanguageId("python"));
        assertEquals(62, judge0Client.getLanguageId("java"));
        assertEquals(54, judge0Client.getLanguageId("cpp"));
        assertEquals(63, judge0Client.getLanguageId("javascript"));
    }

    @Test
    @DisplayName("Should throw InvalidLanguageException for unknown or blank languages")
    void testUnknownLanguageThrows() {
        assertThrows(InvalidLanguageException.class, () -> judge0Client.getLanguageId("rust-unknown"));
        assertThrows(InvalidLanguageException.class, () -> judge0Client.getLanguageId(""));
        assertThrows(InvalidLanguageException.class, () -> judge0Client.getLanguageId(null));
    }

    @Test
    @DisplayName("Should map HTTP 429 to Judge0UnavailableException with quota message")
    void testHandle429TooManyRequests() {
        when(restTemplate.exchange(anyString(), any(), any(), eq(String.class)))
                .thenThrow(HttpClientErrorException.create(HttpStatus.TOO_MANY_REQUESTS, "Too Many Requests", HttpHeaders.EMPTY, null, null));

        Judge0SubmissionRequest req = Judge0SubmissionRequest.builder()
                .languageId(71)
                .sourceCode("print(1)")
                .build();

        Judge0UnavailableException ex = assertThrows(Judge0UnavailableException.class, () ->
                judge0Client.executeBatch(Collections.singletonList(req)));

        assertTrue(ex.getMessage().contains("quota or rate limit"));
    }

    @Test
    @DisplayName("Should map HTTP 401/403 to Judge0UnavailableException with auth message")
    void testHandle401Unauthorized() {
        when(restTemplate.exchange(anyString(), any(), any(), eq(String.class)))
                .thenThrow(HttpClientErrorException.create(HttpStatus.UNAUTHORIZED, "Unauthorized", HttpHeaders.EMPTY, null, null));

        Judge0SubmissionRequest req = Judge0SubmissionRequest.builder()
                .languageId(71)
                .sourceCode("print(1)")
                .build();

        Judge0UnavailableException ex = assertThrows(Judge0UnavailableException.class, () ->
                judge0Client.executeBatch(Collections.singletonList(req)));

        assertTrue(ex.getMessage().contains("authentication failed"));
    }

    @Test
    @DisplayName("Should map network timeout/unreachable to Judge0UnavailableException")
    void testHandleNetworkUnreachable() {
        when(restTemplate.exchange(anyString(), any(), any(), eq(String.class)))
                .thenThrow(new ResourceAccessException("Connection timed out"));

        Judge0SubmissionRequest req = Judge0SubmissionRequest.builder()
                .languageId(71)
                .sourceCode("print(1)")
                .build();

        Judge0UnavailableException ex = assertThrows(Judge0UnavailableException.class, () ->
                judge0Client.executeBatch(Collections.singletonList(req)));

        assertTrue(ex.getMessage().contains("unreachable"));
    }

    @Test
    @DisplayName("Should successfully submit and poll batch results")
    void testSuccessfulBatchSubmissionAndPolling() {
        String submitResponseBody = "[{\"token\":\"tok-123\"}]";
        // Base64 for "hello\n" is "aGVsbG8K"
        String pollResponseBody = "{\"submissions\":[{\"token\":\"tok-123\",\"status_id\":3,\"status\":{\"id\":3,\"description\":\"Accepted\"},\"stdout\":\"aGVsbG8K\",\"time\":\"0.015\",\"memory\":5000}]}";

        when(restTemplate.exchange(contains("/submissions/batch?base64_encoded=true"), eq(org.springframework.http.HttpMethod.POST), any(), eq(String.class)))
                .thenReturn(ResponseEntity.ok(submitResponseBody));

        when(restTemplate.exchange(contains("tokens=tok-123"), eq(org.springframework.http.HttpMethod.GET), any(), eq(String.class)))
                .thenReturn(ResponseEntity.ok(pollResponseBody));

        Judge0SubmissionRequest req = Judge0SubmissionRequest.builder()
                .languageId(71)
                .sourceCode("print('hello')")
                .build();

        List<Judge0SubmissionResponse> results = judge0Client.executeBatch(Collections.singletonList(req));

        assertEquals(1, results.size());
        assertEquals("tok-123", results.get(0).getToken());
        assertEquals(3, results.get(0).getStatusId());
        assertEquals("Accepted", results.get(0).getStatusDescription());
        assertEquals("hello\n", results.get(0).getStdout());
    }
}