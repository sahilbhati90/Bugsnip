package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.SubmissionVerdict;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSubmissionResponse {

    private Long id;
    private Long problemId;
    private String problemTitle;
    private String problemSlug;
    private String language;
    private SubmissionVerdict verdict;
    private int passedCount;
    private int totalCount;
    private Long runtimeMs;
    private Long memoryKb;
    private LocalDateTime createdAt;

    public static UserSubmissionResponse from(Submission submission) {
        if (submission == null) {
            return null;
        }
        return UserSubmissionResponse.builder()
                .id(submission.getId())
                .problemId(submission.getProblem() != null ? submission.getProblem().getId() : null)
                .problemTitle(submission.getProblem() != null ? submission.getProblem().getTitle() : null)
                .problemSlug(submission.getProblem() != null ? submission.getProblem().getSlug() : null)
                .language(submission.getLanguage())
                .verdict(submission.getVerdict())
                .passedCount(submission.getPassedCount())
                .totalCount(submission.getTotalCount())
                .runtimeMs(submission.getRuntimeMs())
                .memoryKb(submission.getMemoryKb())
                .createdAt(submission.getCreatedAt())
                .build();
    }
}
