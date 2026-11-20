package com.company.Bugsnip.ai.checkpoint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreCheckResult {
    private boolean passed;
    private String nudgeMessage;

    public static PreCheckResult pass() {
        return PreCheckResult.builder().passed(true).build();
    }

    public static PreCheckResult nudge(String message) {
        return PreCheckResult.builder().passed(false).nudgeMessage(message).build();
    }
}
