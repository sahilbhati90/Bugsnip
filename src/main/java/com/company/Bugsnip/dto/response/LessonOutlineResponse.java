package com.company.Bugsnip.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LessonOutlineResponse {
    private String courseSlug;
    private String lessonSlug;
    private String title;
    private Integer displayOrder;
    private String contentVersion;
    private Boolean hasAssessment;
    private List<SectionSummaryResponse> sections;
}
