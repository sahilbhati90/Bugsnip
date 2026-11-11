package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.SubmissionVerdict;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubmitResponse {

    private Long id;
    private SubmissionVerdict verdict;
    private int passedCount;
    private int totalCount;
    private Long runtimeMs;
    private Long memoryKb;
    private String errorMessage;
    private Integer failedCaseNumber;
    private Boolean failedCaseIsSample;
    private TestCaseRunResult sampleTestCaseResult;
}

