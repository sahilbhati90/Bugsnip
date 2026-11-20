package com.company.Bugsnip.ai.checkpoint;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssessmentRequest {
    private Long userId;
    private String lessonSlug;
    private String checkpointId;
    private String learnerAnswer;
    private JsonNode checkpointNode;
    private int attempt;
}
