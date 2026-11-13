package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {

    private Long id;
    private String displayName;
    private String email;
    private String avatarUrl;
    private AuthProvider authProvider;
    private String bio;
    private String college;
    private String branch;
    private Integer yearOfStudy;
    private LocalDateTime createdAt;

    public static UserProfileResponse fromEntity(User user) {
        if (user == null) {
            return null;
        }
        String resolvedDisplayName = (user.getDisplayName() != null && !user.getDisplayName().isBlank())
                ? user.getDisplayName()
                : user.getName();

        return UserProfileResponse.builder()
                .id(user.getId())
                .displayName(resolvedDisplayName)
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .authProvider(user.getProvider())
                .bio(user.getBio())
                .college(user.getCollege())
                .branch(user.getBranch())
                .yearOfStudy(user.getYearOfStudy())
                .createdAt(user.getCreatedAt())
                .build();
    }
}

