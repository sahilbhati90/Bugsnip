package com.company.Bugsnip.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AnswerCheckResponse {
    private String questionId;
    private Boolean correct;
    private String explanation;
    private String correctOptionId;
    private Integer attempts;
    private Boolean revealed;
}
