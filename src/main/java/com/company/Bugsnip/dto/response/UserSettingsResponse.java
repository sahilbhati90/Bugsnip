package com.company.Bugsnip.dto.response;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.entity.UserPreference;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettingsResponse {

    private String email;
    private AuthProvider authProvider;
    private LocalDateTime createdAt;
    private String preferredLanguage;
    private Integer editorFontSize;
    private Integer tabSize;

    public static UserSettingsResponse from(User user, UserPreference preference) {
        return UserSettingsResponse.builder()
                .email(user.getEmail())
                .authProvider(user.getProvider())
                .createdAt(user.getCreatedAt())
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
    }
}
