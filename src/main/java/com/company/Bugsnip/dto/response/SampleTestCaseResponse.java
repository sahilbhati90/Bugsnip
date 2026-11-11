package com.company.Bugsnip.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SampleTestCaseResponse {
    private Long id;
    private int orderIndex;
    private String input;
    private String expectedOutput;
}

