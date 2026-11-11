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
public class RunCodeResponse {
    private boolean allPassed;
    private String status;
    private String compileOutput;
    private int totalPassed;
    private int totalCases;
    private List<TestCaseRunResult> testCases;
}

