package com.company.Bugsnip.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestCaseRunResult {
    private Long testCaseId;
    private int orderIndex;
    private String input;
    private String expectedOutput;
    private String actualOutput;
    private String status;
    private boolean passed;
    private String time;
    private String memory;
    private String stderr;
    private String compileOutput;
}

