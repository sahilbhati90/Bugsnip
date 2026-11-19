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
public class AiRequest {

    private AiPurpose purpose;
    private String systemInstruction;
    private String userMessage;
    private Map<String, Object> responseSchema;
    private Double temperature;
    private String thinkingLevel;
    private Integer maxOutputTokens;
    private Long userId;
    private String lessonSlug;
    private String nodeId;
}
