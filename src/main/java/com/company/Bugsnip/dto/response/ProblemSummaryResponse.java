package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProblemSummaryResponse {
    private Long id;
    private Integer problemNumber;
    private String slug;
    private String title;
    private Difficulty difficulty;
    private List<String> tags;
}

