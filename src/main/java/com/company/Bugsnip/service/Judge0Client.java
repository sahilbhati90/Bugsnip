package com.company.Bugsnip.service;

import com.company.Bugsnip.config.Judge0Properties;
import com.company.Bugsnip.dto.judge0.Judge0SubmissionRequest;
import com.company.Bugsnip.dto.judge0.Judge0SubmissionResponse;
import com.company.Bugsnip.exception.InvalidLanguageException;
import com.company.Bugsnip.exception.Judge0UnavailableException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class Judge0Client {

    private final Judge0Properties properties;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private RestTemplate restTemplate;

    @PostConstruct
    public void init() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(15000);
        this.restTemplate = new RestTemplate(factory);

        // Dynamically query supported languages to verify/update IDs
        refreshLanguagesSilently();
    }

    /**
     * Set restTemplate (useful for unit tests).
     */
    public void setRestTemplate(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    /**
     * Resolves the Judge0 language ID for a canonical language name.
     */
    public int getLanguageId(String language) {
        if (!StringUtils.hasText(language)) {
            throw new InvalidLanguageException("Language cannot be empty.");
        }
        String key = language.trim().toLowerCase(Locale.ROOT);
        Integer id = properties.getLanguages().get(key);
        if (id == null) {
            throw new InvalidLanguageException(
                    "Unsupported language: '" + language + "'. Supported languages: " +
                    String.join(", ", properties.getLanguages().keySet())
            );
        }
        return id;
    }

    /**
     * Submits a batch of test case runs to Judge0 and polls for the results.
     */
    public List<Judge0SubmissionResponse> executeBatch(List<Judge0SubmissionRequest> submissions) {
        if (submissions == null || submissions.isEmpty()) {
            return Collections.emptyList();
        }

        String baseUrl = cleanBaseUrl(properties.getBaseUrl());
        HttpHeaders headers = createHeaders();

        // Encode submissions in Base64 to safely handle all compiler messages and character encodings
        List<Judge0SubmissionRequest> encodedSubmissions = submissions.stream()
                .map(s -> Judge0SubmissionRequest.builder()
                        .languageId(s.getLanguageId())
                        .sourceCode(encodeBase64(s.getSourceCode()))
                        .stdin(encodeBase64(s.getStdin()))
                        .expectedOutput(encodeBase64(s.getExpectedOutput()))
                        .cpuTimeLimit(s.getCpuTimeLimit())
                        .memoryLimit(s.getMemoryLimit())
                        .build())
                .collect(Collectors.toList());

        List<String> tokens;
        try {
            Map<String, Object> batchPayload = Collections.singletonMap("submissions", encodedSubmissions);
            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(batchPayload, headers);

            String batchUrl = baseUrl + "/submissions/batch?base64_encoded=true";
            ResponseEntity<String> response = restTemplate.exchange(
                    batchUrl,
                    HttpMethod.POST,
                    requestEntity,
                    String.class
            );

            tokens = parseTokens(response.getBody());
        } catch (HttpStatusCodeException e) {
            log.error("Judge0 batch submission failed with status {}", e.getStatusCode());
            handleHttpException(e);
            return Collections.emptyList();
        } catch (ResourceAccessException e) {
            log.error("Unable to reach Judge0 server: {}", e.getMessage());
            throw new Judge0UnavailableException("Code execution service is currently unreachable. Please try again later.", e);
        } catch (Exception e) {
            log.error("Unexpected error submitting to Judge0: {}", e.getMessage());
            throw new Judge0UnavailableException("Execution service encountered an error. Please try again.", e);
        }

        if (tokens.isEmpty()) {
            throw new Judge0UnavailableException("Failed to receive execution submission tokens from Judge0.");
        }

        // Poll for results and decode Base64
        List<Judge0SubmissionResponse> results = pollBatchResults(baseUrl, headers, tokens);
        for (Judge0SubmissionResponse res : results) {
            res.setStdout(decodeBase64(res.getStdout()));
            res.setStderr(decodeBase64(res.getStderr()));
            res.setCompileOutput(decodeBase64(res.getCompileOutput()));
        }
        return results;
    }

    private List<Judge0SubmissionResponse> pollBatchResults(String baseUrl, HttpHeaders headers, List<String> tokens) {
        String tokenParam = String.join(",", tokens);
        String pollUrl = baseUrl + "/submissions/batch?tokens=" + tokenParam +
                "&base64_encoded=true&fields=token,status_id,status,stdout,stderr,compile_output,time,memory";

        long timeoutMs = properties.getPollTimeoutSeconds() * 1000L;
        long startTime = System.currentTimeMillis();
        HttpEntity<Void> pollEntity = new HttpEntity<>(headers);

        while (System.currentTimeMillis() - startTime < timeoutMs) {
            try {
                ResponseEntity<String> response = restTemplate.exchange(
                        pollUrl,
                        HttpMethod.GET,
                        pollEntity,
                        String.class
                );

                List<Judge0SubmissionResponse> results = parseBatchResults(response.getBody());

                // Check if all are finished (status_id > 2: 1 is In Queue, 2 is Processing)
                boolean allFinished = results.stream()
                        .allMatch(r -> r.getStatusId() != null && r.getStatusId() > 2);

                if (allFinished && results.size() == tokens.size()) {
                    return matchOrder(tokens, results);
                }

                Thread.sleep(Math.max(200, properties.getPollIntervalMs()));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new Judge0UnavailableException("Code execution was interrupted.");
            } catch (HttpStatusCodeException e) {
                handleHttpException(e);
            } catch (ResourceAccessException e) {
                throw new Judge0UnavailableException("Connection lost while waiting for execution results.", e);
            } catch (Exception e) {
                log.warn("Transient error while polling Judge0 results: {}", e.getMessage());
            }
        }

        // Timeout reached while still processing
        log.warn("Judge0 execution polling timed out after {} seconds for tokens: {}",
                properties.getPollTimeoutSeconds(), tokens);

        // Fetch one final status before timeout return
        try {
            ResponseEntity<String> finalResp = restTemplate.exchange(pollUrl, HttpMethod.GET, pollEntity, String.class);
            List<Judge0SubmissionResponse> results = parseBatchResults(finalResp.getBody());
            if (!results.isEmpty()) {
                // For any item still in queue or processing, mark as Time Limit Exceeded
                for (Judge0SubmissionResponse r : results) {
                    if (r.getStatusId() == null || r.getStatusId() <= 2) {
                        r.setStatusId(5);
                        Map<String, Object> map = new HashMap<>();
                        map.put("id", 5);
                        map.put("description", "Time Limit Exceeded");
                        r.setStatus(map);
                    }
                }
                return matchOrder(tokens, results);
            }
        } catch (Exception ignored) {
        }

        throw new Judge0UnavailableException("Code execution timed out. The execution server is currently congested.");
    }

    private List<Judge0SubmissionResponse> matchOrder(List<String> originalTokens, List<Judge0SubmissionResponse> results) {
        Map<String, Judge0SubmissionResponse> map = results.stream()
                .filter(r -> r.getToken() != null)
                .collect(Collectors.toMap(Judge0SubmissionResponse::getToken, r -> r, (a, b) -> a));

        List<Judge0SubmissionResponse> ordered = new ArrayList<>();
        for (String t : originalTokens) {
            ordered.add(map.getOrDefault(t, Judge0SubmissionResponse.builder()
                    .token(t)
                    .statusId(13)
                    .build()));
        }
        return ordered;
    }

    private List<String> parseTokens(String body) {
        if (!StringUtils.hasText(body)) return Collections.emptyList();
        try {
            JsonNode root = objectMapper.readTree(body);
            List<String> tokens = new ArrayList<>();
            if (root.isArray()) {
                for (JsonNode item : root) {
                    if (item.has("token")) {
                        tokens.add(item.get("token").asText());
                    }
                }
            } else if (root.has("submissions") && root.get("submissions").isArray()) {
                for (JsonNode item : root.get("submissions")) {
                    if (item.has("token")) {
                        tokens.add(item.get("token").asText());
                    }
                }
            }
            return tokens;
        } catch (Exception e) {
            log.error("Failed to parse tokens from Judge0 response: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    private List<Judge0SubmissionResponse> parseBatchResults(String body) {
        if (!StringUtils.hasText(body)) return Collections.emptyList();
        try {
            JsonNode root = objectMapper.readTree(body);
            if (root.isArray()) {
                return objectMapper.readValue(body, new TypeReference<List<Judge0SubmissionResponse>>() {});
            } else if (root.has("submissions")) {
                return objectMapper.readValue(root.get("submissions").toString(), new TypeReference<List<Judge0SubmissionResponse>>() {});
            }
        } catch (Exception e) {
            log.error("Failed to parse Judge0 batch results: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    private void handleHttpException(HttpStatusCodeException e) {
        if (e.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
            throw new Judge0UnavailableException("Judge0 execution quota or rate limit exceeded. Please try again later.", e);
        }
        if (e.getStatusCode() == HttpStatus.UNAUTHORIZED || e.getStatusCode() == HttpStatus.FORBIDDEN) {
            throw new Judge0UnavailableException("Judge0 authentication failed. Please check backend API configuration.", e);
        }
        if (e.getStatusCode().is5xxServerError()) {
            throw new Judge0UnavailableException("Execution server returned a server error (" + e.getStatusCode() + ").", e);
        }
        throw new Judge0UnavailableException("Execution service returned error: " + e.getMessage(), e);
    }

    private HttpHeaders createHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));

        if (StringUtils.hasText(properties.getApiKey())) {
            headers.set("X-RapidAPI-Key", properties.getApiKey().trim());
            if (StringUtils.hasText(properties.getApiHost())) {
                headers.set("X-RapidAPI-Host", properties.getApiHost().trim());
            }
        }
        if (StringUtils.hasText(properties.getAuthToken())) {
            headers.set("X-Auth-Token", properties.getAuthToken().trim());
        }
        return headers;
    }

    private String cleanBaseUrl(String url) {
        if (!StringUtils.hasText(url)) return "https://judge0-ce.p.rapidapi.com";
        return url.trim().replaceAll("/+$", "");
    }

    /**
     * Silently queries Judge0 for languages and updates mapped IDs if available.
     */
    public void refreshLanguagesSilently() {
        try {
            String url = cleanBaseUrl(properties.getBaseUrl()) + "/languages";
            HttpHeaders headers = createHeaders();
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                if (root.isArray()) {
                    for (JsonNode langNode : root) {
                        int id = langNode.path("id").asInt();
                        String name = langNode.path("name").asText("");

                        if (name.startsWith("Python (3.")) {
                            properties.getLanguages().put("python", id);
                        } else if (name.startsWith("Java (") && !name.contains("JavaFX")) {
                            properties.getLanguages().put("java", id);
                        } else if (name.startsWith("C++ (GCC")) {
                            properties.getLanguages().put("cpp", id);
                        } else if (name.startsWith("JavaScript (Node.js")) {
                            properties.getLanguages().put("javascript", id);
                        }
                    }
                    log.info("Successfully refreshed Judge0 language IDs: {}", properties.getLanguages());
                }
            }
        } catch (Exception e) {
            log.info("Could not fetch remote Judge0 languages on startup (using fallback defaults: {}). Reason: {}",
                    properties.getLanguages(), e.getMessage());
        }
    }

    private String encodeBase64(String str) {
        if (str == null) return null;
        return Base64.getEncoder().encodeToString(str.getBytes(StandardCharsets.UTF_8));
    }

    private String decodeBase64(String str) {
        if (str == null || str.isBlank()) return str;
        try {
            return new String(Base64.getDecoder().decode(str.trim()), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return str;
        }
    }
}