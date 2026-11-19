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
public class CheckpointRevealResponse {
    private String checkpointId;
    private List<Object> rubric;
    private String whyItMatters;
    private String followUp;
}
