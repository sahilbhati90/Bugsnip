package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProblemDetailResponse {
    private Long id;
    private Integer problemNumber;
    private String prevSlug;
    private String nextSlug;
    private String slug;
    private String title;
    private String description;
    private Difficulty difficulty;
    private List<String> tags;
    private String constraintsText;
    private int timeLimitMs;
    private int memoryLimitKb;
    private List<SampleTestCaseResponse> sampleTestCases;
    private Map<String, String> starterCodes;
}

