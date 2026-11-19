package com.company.Bugsnip.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckAnswerRequest {
    private String optionId;
    @Builder.Default
    private Boolean showAnswer = false;

    public boolean isShowAnswer() {
        return Boolean.TRUE.equals(showAnswer);
    }
}
