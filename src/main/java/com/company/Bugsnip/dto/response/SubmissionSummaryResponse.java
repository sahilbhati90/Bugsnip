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
public class SubmissionSummaryResponse {

    private Long id;
    private String language;
    private SubmissionVerdict verdict;
    private int passedCount;
    private int totalCount;
    private Long runtimeMs;
    private Long memoryKb;
    private LocalDateTime createdAt;
}

