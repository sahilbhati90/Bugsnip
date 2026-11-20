package com.company.Bugsnip.ai.checkpoint;

import com.company.Bugsnip.dto.response.CheckpointAnswerStatus;
import com.company.Bugsnip.dto.response.RubricItemDto;
import com.company.Bugsnip.entity.TutorInteractionOutcome;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Phase 4a default assessor seam implementation.
 * Returns a self-check evaluation outcome with the author rubric and reasoning,
 * without making external AI calls.
 * Phase 4b will introduce an AI assessor that falls back to this implementation.
 */
@Component
@Primary
public class FallbackCheckpointAssessor implements CheckpointAssessor {

    @Override
    public AssessmentOutcome assess(AssessmentRequest request) {
        JsonNode node = request.getCheckpointNode();

        List<RubricItemDto> rubricItems = new ArrayList<>();
        if (node != null && node.has("rubric") && node.get("rubric").isArray()) {
            for (JsonNode item : node.get("rubric")) {
                if (item.isObject()) {
                    rubricItems.add(RubricItemDto.builder()
                            .id(item.path("id").asText())
                            .text(item.path("text").asText())
                            .build());
                } else if (item.isTextual()) {
                    rubricItems.add(RubricItemDto.builder()
                            .id("r" + (rubricItems.size() + 1))
                            .text(item.asText())
                            .build());
                }
            }
        }

        String whyItMatters = null;
        if (node != null && node.has("whyItMatters") && !node.get("whyItMatters").isNull()) {
            whyItMatters = node.get("whyItMatters").asText();
        }

        String followUp = null;
        if (node != null && node.has("followUp") && !node.get("followUp").isNull()) {
            followUp = node.get("followUp").asText();
        }

        return AssessmentOutcome.builder()
                .status(CheckpointAnswerStatus.SELF_CHECK)
                .interactionOutcome(TutorInteractionOutcome.SELF_CHECK)
                .rubric(rubricItems)
                .whyItMatters(whyItMatters)
                .followUp(followUp)
                .attempt(request.getAttempt())
                .build();
    }
}
