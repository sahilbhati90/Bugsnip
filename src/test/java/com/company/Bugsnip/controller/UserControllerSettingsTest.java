package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.DeleteAccountRequest;
import com.company.Bugsnip.dto.request.UpdateSettingsRequest;
import com.company.Bugsnip.dto.response.UserDataExportResponse;
import com.company.Bugsnip.dto.response.UserSettingsResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.exception.GlobalExceptionHandler;
import com.company.Bugsnip.exception.SettingsValidationException;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.RateLimiterService;
import com.company.Bugsnip.service.UserService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class UserControllerSettingsTest {

    @Mock
    private UserService userService;

    @Mock
    private RateLimiterService rateLimiterService;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        UserController controller = new UserController(userService, rateLimiterService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private Authentication authForUser(Long id, String email) {
        UserPrincipal principal = new UserPrincipal(
                id,
                "Alex Mercer",
                email,
                null,
                AuthProvider.GITHUB,
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    @DisplayName("GET /api/users/me/settings returns 401 when unauthenticated")
    void getSettingsUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/users/me/settings"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/users/me/settings returns 200 with settings when authenticated")
    void getSettingsAuthenticatedReturns200() throws Exception {
        UserSettingsResponse response = UserSettingsResponse.builder()
                .email("alex@example.com")
                .authProvider(AuthProvider.GITHUB)
                .createdAt(LocalDateTime.of(2025, 9, 14, 10, 0))
                .preferredLanguage("cpp")
                .editorFontSize(16)
                .tabSize(2)
                .build();

        when(userService.getUserSettings(100L)).thenReturn(response);

        mockMvc.perform(get("/api/users/me/settings")
                        .principal(authForUser(100L, "alex@example.com")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alex@example.com"))
                .andExpect(jsonPath("$.authProvider").value("GITHUB"))
                .andExpect(jsonPath("$.preferredLanguage").value("cpp"))
                .andExpect(jsonPath("$.editorFontSize").value(16))
                .andExpect(jsonPath("$.tabSize").value(2));
    }

    @Test
    @DisplayName("PATCH /api/users/me/settings returns 401 when unauthenticated")
    void patchSettingsUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(patch("/api/users/me/settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"editorFontSize\": 18}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("PATCH /api/users/me/settings returns 400 with field errors on invalid payload")
    void patchSettingsValidationErrorsReturns400() throws Exception {
        when(userService.updateUserSettings(eq(100L), any(UpdateSettingsRequest.class)))
                .thenThrow(new SettingsValidationException(Map.of(
                        "editorFontSize", "Editor font size must be between 12 and 20"
                )));

        mockMvc.perform(patch("/api/users/me/settings")
                        .principal(authForUser(100L, "alex@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"editorFontSize\": 25}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors.editorFontSize").value("Editor font size must be between 12 and 20"));
    }

    @Test
    @DisplayName("PATCH /api/users/me/settings updates settings successfully")
    void patchSettingsUpdatesSuccessfully() throws Exception {
        UserSettingsResponse response = UserSettingsResponse.builder()
                .email("alex@example.com")
                .authProvider(AuthProvider.GITHUB)
                .createdAt(LocalDateTime.of(2025, 9, 14, 10, 0))
                .preferredLanguage("javascript")
                .editorFontSize(16)
                .tabSize(4)
                .build();

        when(userService.updateUserSettings(eq(100L), any(UpdateSettingsRequest.class)))
                .thenReturn(response);

        mockMvc.perform(patch("/api/users/me/settings")
                        .principal(authForUser(100L, "alex@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"preferredLanguage\": \"javascript\", \"editorFontSize\": 16}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preferredLanguage").value("javascript"))
                .andExpect(jsonPath("$.editorFontSize").value(16));

        verify(rateLimiterService).checkSettingsUpdateRateLimit(100L);
    }

    @Test
    @DisplayName("GET /api/users/me/export returns 401 when unauthenticated")
    void exportUserDataUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/users/me/export"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/users/me/export returns 200 and Content-Disposition header when authenticated")
    void exportUserDataReturns200WithAttachmentHeader() throws Exception {
        UserDataExportResponse export = UserDataExportResponse.builder()
                .exportedAt(LocalDateTime.now())
                .profile(UserDataExportResponse.ProfileExport.builder()
                        .id(100L)
                        .email("alex@example.com")
                        .displayName("Alex Mercer")
                        .build())
                .preferences(UserDataExportResponse.PreferencesExport.builder()
                        .preferredLanguage("python")
                        .editorFontSize(14)
                        .tabSize(4)
                        .build())
                .submissions(Collections.emptyList())
                .build();

        when(userService.exportUserData(100L)).thenReturn(export);

        mockMvc.perform(get("/api/users/me/export")
                        .principal(authForUser(100L, "alex@example.com")))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bugsnip-data-export.json\""))
                .andExpect(jsonPath("$.profile.email").value("alex@example.com"))
                .andExpect(jsonPath("$.preferences.preferredLanguage").value("python"));
    }

    @Test
    @DisplayName("DELETE /api/users/me returns 401 when unauthenticated")
    void deleteUserAccountUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(delete("/api/users/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmationEmail\": \"alex@example.com\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("DELETE /api/users/me returns 400 when confirmation email does not match")
    void deleteUserAccountMismatchedEmailReturns400() throws Exception {
        doThrow(new SettingsValidationException("confirmationEmail", "Confirmation email does not match your account email."))
                .when(userService).deleteUserAccount(eq(100L), any(DeleteAccountRequest.class), any(), any());

        mockMvc.perform(delete("/api/users/me")
                        .principal(authForUser(100L, "alex@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmationEmail\": \"wrong@example.com\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.confirmationEmail").value("Confirmation email does not match your account email."));
    }

    @Test
    @DisplayName("DELETE /api/users/me returns 204 No Content upon successful deletion")
    void deleteUserAccountSucceedsWith204() throws Exception {
        doNothing().when(userService).deleteUserAccount(eq(100L), any(DeleteAccountRequest.class), any(), any());

        mockMvc.perform(delete("/api/users/me")
                        .principal(authForUser(100L, "alex@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmationEmail\": \"alex@example.com\"}"))
                .andExpect(status().isNoContent());

        verify(userService).deleteUserAccount(eq(100L), any(DeleteAccountRequest.class), any(), any());
    }
}
