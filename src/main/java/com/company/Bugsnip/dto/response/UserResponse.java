package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private Long id;
    private String name;
    private String email;
    private String avatarUrl;
    private AuthProvider provider;
    private boolean emailVerified;

    public static UserResponse fromEntity(User user) {
        if (user == null) {
            return null;
        }
        String effectiveName = (user.getDisplayName() != null && !user.getDisplayName().isBlank())
                ? user.getDisplayName()
                : user.getName();
        return UserResponse.builder()
                .id(user.getId())
                .name(effectiveName)
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .provider(user.getProvider())
                .emailVerified(user.isEmailVerified())
                .build();
    }
}
