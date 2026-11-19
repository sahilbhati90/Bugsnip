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
public class LessonProgressOverviewDto {
    private String lessonSlug;
    private String title;
    private String status;
    private int totalSections;
    private int completedSections;
    private int progressPercent;
    private AssessmentSummaryDto latestAssessment;
    private AssessmentSummaryDto bestAssessment;
}
