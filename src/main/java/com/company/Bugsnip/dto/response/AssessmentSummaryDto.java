package com.company.Bugsnip.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessmentSummaryDto {
    private int score;
    private int total;
    private boolean passed;
    private String band;
    private LocalDateTime createdAt;
}
