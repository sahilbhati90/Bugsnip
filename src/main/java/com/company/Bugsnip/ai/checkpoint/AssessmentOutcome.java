package com.company.Bugsnip.ai.checkpoint;

import com.company.Bugsnip.dto.response.CheckpointAnswerStatus;
import com.company.Bugsnip.dto.response.RubricItemDto;
import com.company.Bugsnip.dto.response.RubricResultDto;
import com.company.Bugsnip.entity.TutorInteractionOutcome;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssessmentOutcome {
    private CheckpointAnswerStatus status;
    private String message;
    private List<RubricItemDto> rubric;
    private List<RubricResultDto> results;
    private String feedback;
    private String whyItMatters;
    private String followUp;
    private int attempt;
    private TutorInteractionOutcome interactionOutcome;
    private Integer promptTokens;
    private Integer outputTokens;
    private Long latencyMs;
}
