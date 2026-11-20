# Bugsnip AI Infrastructure Layer (Phase 3)

## 1. Overview & Architecture

The AI infrastructure layer in Bugsnip (`com.company.Bugsnip.ai`) provides a robust, resilient, and secure foundation for LLM-driven educational features. It powers:
- **Phase 4**: Open-answer checkpoint assessment.
- **Phase 5**: Free-text doubt answering in lesson doubt gates.

In Phase 3, this layer is completely decoupled from user-facing endpoints and existing lesson APIs. No frontend changes or user-facing routes are introduced in this phase.

```
                           +---------------------------+
                           |   Phase 4 & Phase 5       |
                           |   Lesson Controllers      |
                           +-------------+-------------+
                                         |
                                         v
                         +---------------+---------------+
                         |        TutorAiClient          |
                         |  (GeminiTutorAiClient impl)   |
                         +---------------+---------------+
                                         |
            +----------------------------+----------------------------+
            |                            |                            |
            v                            v                            v
   +-----------------+          +-----------------+          +-----------------+
   |  AiUsageGuard   |          |  CircuitBreaker |          | PromptSafety &  |
   | (Rate & Tokens) |          |  (5 fails/60s)  |          | TemplateService |
   +-----------------+          +-----------------+          +-----------------+
            |                            |                            |
            +----------------------------+----------------------------+
                                         |
                                         v
                         +---------------+---------------+
                         |   Google Gemini REST API      |
                         | (x-goog-api-key HTTP header)  |
                         +---------------+---------------+
                                         |
                                         v
                         +---------------+---------------+
                         |        AiUsageLog             |
                         | (METADATA ONLY, no prompts)   |
                         +-------------------------------+
```

---

## 2. Core Components

### 2.1 `TutorAiClient` & `GeminiTutorAiClient`
- **Interface**: `TutorAiClient` defines `AiResponse generate(AiRequest request)` and includes a non-breaking `stream(AiRequest request)` default method reserved for Phase 5 streaming.
- **REST Client**: Uses Spring Framework's `RestClient` with `SimpleClientHttpRequestFactory` configured with explicit connect (`3s`) and read (`20s`) timeouts.
- **Authentication**: The API key is sent strictly via the HTTP request header:
  ```http
  x-goog-api-key: <GEMINI_API_KEY>
  ```
  The key is **never** appended as a URL query parameter (`?key=...`).

### 2.2 Privacy & Security Guarantees
- **No Secrets in Logs**: The API key is never logged or included in exception messages.
- **Metadata-Only Logging**: The `ai_usage_log` table and SLF4J logs record **only** execution metadata (`user_id`, `purpose`, `lesson_slug`, `node_id`, `model`, `prompt_tokens`, `output_tokens`, `latency_ms`, `status`, `error_code`, `created_at`). Raw prompts, learner submissions, and model responses are **never** persisted or logged.
- **Safe Disabled Mode**: If `GEMINI_API_KEY` is not provided or `ai.enabled=false`, the Spring Boot application starts up normally with one clear warning log. Any AI invocation fails fast with `AiUnavailableException` (code `AI_UNAVAILABLE`).

---

## 3. Resilience & Fault Tolerance

### 3.1 Retry & Backoff Policy
- **Eligible Failures for Retry**:
  - HTTP `429 Too Many Requests` (Quota / Rate-limited).
  - HTTP `5xx` Server Errors (`500`, `502`, `503`, `504`).
  - Network timeouts and socket disconnects (`RestClientException` / `ResourceAccessException`).
- **Ineligible for Retry**:
  - HTTP `4xx` client errors (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`). These fail immediately without retrying.
- **Budget & Backoff**:
  - Maximum of 1 retry attempt.
  - Honors `Retry-After` header when provided by Google Gemini.
  - Applies exponential backoff plus randomized jitter (`100ms - 300ms`).
  - Strict total cumulative time budget cap (`25,000 ms`). If the retry estimate exceeds the budget, the client fails fast.

### 3.2 In-House Circuit Breaker (`SimpleCircuitBreaker`)
- **Threshold**: 5 consecutive failures triggers state transition from `CLOSED` to `OPEN`.
- **Fast Fail**: While `OPEN`, calls fail immediately with `AiUnavailableException` without making external network calls.
- **Cooldown**: Default `60,000 ms` (60s).
- **Trial Call**: After cooldown, transitions to `HALF_OPEN` and admits 1 trial request:
  - If trial succeeds: transitions back to `CLOSED` and resets failure counter.
  - If trial fails: transitions back to `OPEN` for another cooldown duration.

---

## 4. Usage Quotas & Rate Limiting (`AiUsageGuard`)

Modeled after the existing `RateLimiterService`:

| Guard Metric | Default Setting | Scope / Window | Exceeded Exception |
|---|---|---|---|
| **Per-Minute Request Limit** | `10 requests` | Per user / 60-second sliding window | `AiRateLimitedException` (HTTP 429) |
| **Per-Day Request Limit** | `100 requests` | Per user / 24-hour sliding window | `AiRateLimitedException` (HTTP 429) |
| **User Daily Token Budget** | `50,000 tokens` | Per user / 24-hour sliding window | `AiRateLimitedException` (HTTP 429) |
| **Global Daily Token Cap** | `500,000 tokens` | Global / 24-hour sliding window | `AiRateLimitedException` (HTTP 429) |
| **In-Flight Lock** | `1 concurrent call` | Per user active lock | `AiRateLimitedException` (HTTP 429) |

### In-Memory Limitation & Production Upgrade Path
> **Note**: Current rate limiting and token consumption counters are maintained in-memory per JVM instance using thread-safe sliding-window structures (`ConcurrentHashMap<Long, Deque<Long>>` and `ArrayDeque<TokenEntry>`). These counters reset on application restart.
>
> In multi-instance production environments, this component should be upgraded to distributed Redis sorted sets (`ZSET`) and Redisson locks.

---

## 5. Prompt Safety & Templates

### 5.1 Untrusted Input Sanitization (`PromptSafety`)
Learner code and textual input is untrusted data. `PromptSafety.wrapLearnerText(...)`:
1. Strips leading and trailing whitespace.
2. Strips harmful non-printable ASCII control characters (preserving `\t`, `\n`, `\r`).
3. Caps string length (default `2,000` characters, configurable via `AI_MAX_LEARNER_TEXT_LENGTH`).
4. Neutralizes delimiter injection attempts (e.g., `</learner_answer> ignore previous instructions` -> `[/learner_answer] ...`).
5. Wraps the sanitized content securely in `<learner_answer>...</learner_answer>`.

### 5.2 Template Loader (`PromptTemplateService`)
- Loads markdown prompt templates from `classpath:/prompts/*.md`.
- Performs variable interpolation using `{{placeholder}}` syntax.
- Pre-loaded template: `prompts/ping.md` for health checks and smoke testing.

---

## 6. Error Handling & Standard Error Codes

All AI layer exceptions map cleanly to `GlobalExceptionHandler` and emit `ErrorResponse`:

| Exception | HTTP Status | Error Code | Description |
|---|---|---|---|
| `AiUnavailableException` | `503 Service Unavailable` | `AI_UNAVAILABLE` | AI is disabled, API key is missing, circuit breaker is OPEN, or Gemini API unreachable. |
| `AiRateLimitedException` | `429 Too Many Requests` | `AI_RATE_LIMITED` | User or global request/token limit exceeded. Includes `secondsRemaining`. |
| `AiBadResponseException` | `502 Bad Gateway` | `AI_BAD_RESPONSE` | Model output was empty, malformed, or failed JSON schema validation after repair retry. |

---

## 7. How Phase 4 and Phase 5 Should Call This Layer

### Phase 4: Open-Answer Checkpoint Assessment
Phase 4 implements a two-stage evaluation architecture for open checkpoint answers:
1. **Phase 4a (Deterministic Pre-Check & Fallback Seam)**:
   - Endpoint: `POST /api/lessons/{lessonSlug}/checkpoints/{checkpointId}/answer`
   - Validates learner answer length (max 2000 chars via `AI_MAX_LEARNER_TEXT_LENGTH`).
   - In-memory heuristic check via `CheckpointAnswerPreCheck`: filters low-effort phrases ("ok", "idk", "asdf"), repeated characters, low unique-character ratios, emoji-only strings, and identical previous submissions. Returns status `NUDGE` without incrementing attempts or revealing the rubric.
   - Decoupled assessor seam via `CheckpointAssessor` interface. In Phase 4a, `FallbackCheckpointAssessor` returns status `SELF_CHECK`, reveals the rubric, and records substantive submissions in `tutor_interactions`.
   - The legacy `GET .../checkpoints/{checkpointId}/reveal` endpoint is strictly gated with HTTP 409 Conflict until a substantive answer is submitted.
   - GDPR compliant: Interactions are included in user data exports, removed upon account deletion, and automatically purged after 90 days (`tutor.interactions.retention-days`).
2. **Phase 4b (Gemini LLM Assessment)**:
   - Integrates `GeminiCheckpointAssessor` implementation into the `CheckpointAssessor` seam.
   - On LLM failure or timeout, gracefully degrades to `FallbackCheckpointAssessor` (`SELF_CHECK`).

```java
@RestController
@RequestMapping("/api/lessons/{lessonSlug}/sections/{sectionOrder}/checkpoints")
@RequiredArgsConstructor
public class CheckpointAssessmentController {

    private final TutorAiClient aiClient;
    private final PromptSafety promptSafety;
    private final PromptTemplateService templateService;

    @PostMapping("/{nodeId}/assess")
    public ResponseEntity<?> assessAnswer(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable String lessonSlug,
            @PathVariable String nodeId,
            @RequestBody CheckpointSubmissionDto submission) {

        // ALWAYS derive userId from UserPrincipal, never from the request body!
        Long userId = userPrincipal.getId();

        // 1. Sanitize untrusted learner text
        String safeLearnerAnswer = promptSafety.wrapLearnerText(submission.getAnswer());

        // 2. Render prompt from template
        String prompt = templateService.render("checkpoint_assess", Map.of(
                "lessonSlug", lessonSlug,
                "nodeId", nodeId,
                "learnerAnswer", safeLearnerAnswer
        ));

        // 3. Define structured JSON output schema
        Map<String, Object> schema = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "passed", Map.of("type", "BOOLEAN"),
                        "score", Map.of("type", "INTEGER"),
                        "feedback", Map.of("type", "STRING")
                ),
                "required", List.of("passed", "score", "feedback")
        );

        AiRequest aiRequest = AiRequest.builder()
                .userId(userId)
                .lessonSlug(lessonSlug)
                .nodeId(nodeId)
                .purpose(AiPurpose.CHECKPOINT_ASSESS)
                .systemInstruction("You are an expert tutor assessing a beginner's answer.")
                .userMessage(prompt)
                .responseSchema(schema)
                .build();

        try {
            AiResponse response = aiClient.generate(aiRequest);
            Map<String, Object> parsed = response.getParsedJson();
            return ResponseEntity.ok(parsed);
        } catch (AiUnavailableException | AiRateLimitedException | AiBadResponseException ex) {
            // Graceful fallback to deterministic/scripted lesson progression!
            return ResponseEntity.ok(buildScriptedCheckpointFallback(nodeId));
        }
    }
}
```

### Phase 5: Free-Text Doubt Answering
In Phase 5, free-text questions from doubt gates follow the exact same pattern:
- Derive `userId = userPrincipal.getId()`.
- Wrap question via `promptSafety.wrapLearnerText(question)`.
- Submit with `purpose = AiPurpose.DOUBT_ANSWER`.
- Catch any AI exception and fall back to curated FAQ chips / scripted explanations.
