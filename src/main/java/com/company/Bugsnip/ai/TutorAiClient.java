package com.company.Bugsnip.ai;

import com.company.Bugsnip.ai.dto.AiRequest;
import com.company.Bugsnip.ai.dto.AiResponse;

/**
 * High-level AI client interface for educational tutoring interactions.
 * Provides unified generation with rate limiting, circuit breaking, usage logging,
 * and structured response schema validation.
 */
public interface TutorAiClient {

    /**
     * Executes a synchronous AI content generation request.
     *
     * @param request the structured AI generation request
     * @return the generated AI response including token usage metadata
     */
    AiResponse generate(AiRequest request);

    /**
     * Extension hook reserved for Phase 5 streaming responses (Server-Sent Events / WebSockets)
     * without breaking existing Phase 3 and Phase 4 callers.
     */
    default Object stream(AiRequest request) {
        throw new UnsupportedOperationException("AI streaming is not implemented in Phase 3. Reserved for Phase 5.");
    }
}
