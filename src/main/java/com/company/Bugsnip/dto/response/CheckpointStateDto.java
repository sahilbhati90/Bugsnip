package com.company.Bugsnip.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckpointStateDto {
    private String nodeId;
    private int attempts;
    private boolean answered;
    private Boolean correctFirstTry;
    private boolean revealed;
}
