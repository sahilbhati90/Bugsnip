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
public class LessonSectionDetailResponse {
    private String lessonSlug;
    private Integer sectionOrder;
    private String slug;
    private String title;
    private List<Object> nodes;
}
