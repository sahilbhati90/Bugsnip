package com.company.Bugsnip.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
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
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CheckpointAnswerResponse {
    private CheckpointAnswerStatus status;
    private String message;
    private List<RubricItemDto> rubric;
    private List<RubricResultDto> results;
    private String feedback;
    private String whyItMatters;
    private String followUp;
    private int attempt;
}
