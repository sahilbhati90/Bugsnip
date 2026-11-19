package com.company.Bugsnip.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiResponse {

    private String text;
    private Map<String, Object> parsedJson;
    private Integer promptTokens;
    private Integer outputTokens;
    private Integer totalTokens;
    private Long latencyMs;
    private String model;
    private String finishReason;
}
