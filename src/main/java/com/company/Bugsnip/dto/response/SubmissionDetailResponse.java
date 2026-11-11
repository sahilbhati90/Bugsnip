package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.SubmissionVerdict;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubmissionDetailResponse {

    private Long id;
    private String problemSlug;
    private String problemTitle;
    private String language;
    private String sourceCode;
    private SubmissionVerdict verdict;
    private int passedCount;
    private int totalCount;
    private Long runtimeMs;
    private Long memoryKb;
    private String errorMessage;
    private LocalDateTime createdAt;
}

