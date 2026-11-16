package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.SubmissionVerdict;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.entity.UserPreference;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDataExportResponse {

    private LocalDateTime exportedAt;
    private ProfileExport profile;
    private PreferencesExport preferences;
    private List<SubmissionExport> submissions;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProfileExport {
        private Long id;
        private String displayName;
        private String name;
        private String email;
        private String avatarUrl;
        private String bio;
        private String college;
        private String branch;
        private Integer yearOfStudy;
        private AuthProvider authProvider;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PreferencesExport {
        private String preferredLanguage;
        private Integer editorFontSize;
        private Integer tabSize;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubmissionExport {
        private Long id;
        private Long problemId;
        private String problemTitle;
        private String problemSlug;
        private String language;
        private String sourceCode;
        private SubmissionVerdict verdict;
        private Integer passedCount;
        private Integer totalCount;
        private Long runtimeMs;
        private Long memoryKb;
        private LocalDateTime createdAt;
    }

    public static UserDataExportResponse from(
            User user,
            UserPreference preference,
            List<Submission> submissions
    ) {
        ProfileExport profileExport = ProfileExport.builder()
                .id(user.getId())
                .displayName(user.getDisplayName() != null ? user.getDisplayName() : user.getName())
                .name(user.getName())
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .college(user.getCollege())
                .branch(user.getBranch())
                .yearOfStudy(user.getYearOfStudy())
                .authProvider(user.getProvider())
                .createdAt(user.getCreatedAt())
                .build();

        PreferencesExport prefExport = PreferencesExport.builder()
                .preferredLanguage(preference != null && preference.getPreferredLanguage() != null
                        ? preference.getPreferredLanguage()
                        : UserPreference.DEFAULT_PREFERRED_LANGUAGE)
                .editorFontSize(preference != null && preference.getEditorFontSize() != null
                        ? preference.getEditorFontSize()
                        : UserPreference.DEFAULT_FONT_SIZE)
                .tabSize(preference != null && preference.getTabSize() != null
                        ? preference.getTabSize()
                        : UserPreference.DEFAULT_TAB_SIZE)
                .build();

        List<SubmissionExport> submissionExports = submissions != null
                ? submissions.stream()
                .map(s -> SubmissionExport.builder()
                        .id(s.getId())
                        .problemId(s.getProblem() != null ? s.getProblem().getId() : null)
                        .problemTitle(s.getProblem() != null ? s.getProblem().getTitle() : null)
                        .problemSlug(s.getProblem() != null ? s.getProblem().getSlug() : null)
                        .language(s.getLanguage())
                        .sourceCode(s.getSourceCode())
                        .verdict(s.getVerdict())
                        .passedCount(s.getPassedCount())
                        .totalCount(s.getTotalCount())
                        .runtimeMs(s.getRuntimeMs())
                        .memoryKb(s.getMemoryKb())
                        .createdAt(s.getCreatedAt())
                        .build())
                .collect(Collectors.toList())
                : Collections.emptyList();

        return UserDataExportResponse.builder()
                .exportedAt(LocalDateTime.now())
                .profile(profileExport)
                .preferences(prefExport)
                .submissions(submissionExports)
                .build();
    }
}
