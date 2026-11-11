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
    private AuthProvider provider;
    private boolean emailVerified;

    public static UserResponse fromEntity(User user) {
        if (user == null) {
            return null;
        }
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .provider(user.getProvider())
                .emailVerified(user.isEmailVerified())
                .build();
    }
}
