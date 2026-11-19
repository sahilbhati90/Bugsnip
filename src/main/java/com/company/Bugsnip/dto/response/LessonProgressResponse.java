package com.company.Bugsnip.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class LessonProgressResponse {
    private String lessonSlug;
    private String status;
    private Integer currentSectionOrder;
    private String currentNodeId;
    private String contentVersion;
    private List<Integer> completedSections;
    private Map<String, CheckpointStateDto> checkpoints;
    private AssessmentSummaryDto latestAssessment;
    private AssessmentSummaryDto bestAssessment;
    private LocalDateTime completedAt;
    private LocalDateTime updatedAt;
}
