package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.exception.GlobalExceptionHandler;
import com.company.Bugsnip.exception.ProfileValidationException;
import com.company.Bugsnip.exception.RateLimitExceededException;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.RateLimiterService;
import com.company.Bugsnip.service.UserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UserControllerProfileTest {

    @Mock
    private UserService userService;

    @Mock
    private RateLimiterService rateLimiterService;

    private MockMvc mockMvc;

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
                "Alex Rivera",
                email,
                null,
                AuthProvider.GOOGLE,
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    @DisplayName("GET /api/users/me returns 401 when unauthenticated")
    void getProfileUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(userService);
    }

    @Test
    @DisplayName("PATCH /api/users/me returns 401 when unauthenticated")
    void patchProfileUnauthenticatedReturns401() throws Exception {
        mockMvc.perform(patch("/api/users/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Attacker\"}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(userService, rateLimiterService);
    }

    @Test
    @DisplayName("PATCH /api/users/me cannot edit another user or overwrite read-only fields")
    void patchCannotEditAnotherUserOrProtectedFields() throws Exception {
        Authentication auth = authForUser(10L, "alex@example.com");

        UserProfileResponse expected = UserProfileResponse.builder()
                .id(10L)
                .displayName("Alex Updated")
                .email("alex@example.com")
                .authProvider(AuthProvider.GOOGLE)
                .createdAt(LocalDateTime.of(2026, 10, 1, 10, 0))
                .build();

        when(userService.updateCurrentUserProfile(eq(10L), any(UpdateProfileRequest.class)))
                .thenReturn(expected);

        // Request attempts to spoof another user's id, email, provider, and role
        String spoofPayload = """
                {
                  "id": 999,
                  "userId": 999,
                  "email": "victim@example.com",
                  "authProvider": "GITHUB",
                  "provider": "GITHUB",
                  "role": "ADMIN",
                  "displayName": "Alex Updated"
                }
                """;

        mockMvc.perform(patch("/api/users/me")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(spoofPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.email").value("alex@example.com"))
                .andExpect(jsonPath("$.authProvider").value("GOOGLE"))
                .andExpect(jsonPath("$.displayName").value("Alex Updated"));

        verify(rateLimiterService).checkProfileUpdateRateLimit(10L);
        verify(userService).updateCurrentUserProfile(eq(10L), any(UpdateProfileRequest.class));
        verifyNoMoreInteractions(userService);
    }

    @Test
    @DisplayName("PATCH /api/users/me returns 400 with field errors when validation fails")
    void patchReturns400WithFieldErrors() throws Exception {
        Authentication auth = authForUser(10L, "alex@example.com");

        when(userService.updateCurrentUserProfile(eq(10L), any(UpdateProfileRequest.class)))
                .thenThrow(new ProfileValidationException(Map.of(
                        "displayName", "Display name must be between 2 and 50 characters",
                        "yearOfStudy", "Year of study must be between 1 and 4"
                )));

        mockMvc.perform(patch("/api/users/me")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"A\",\"yearOfStudy\":9}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.errors.displayName").value("Display name must be between 2 and 50 characters"))
                .andExpect(jsonPath("$.errors.yearOfStudy").value("Year of study must be between 1 and 4"));
    }

    @Test
    @DisplayName("PATCH /api/users/me returns 429 when rate limited")
    void patchReturns429WhenRateLimited() throws Exception {
        Authentication auth = authForUser(10L, "alex@example.com");
        doThrow(new RateLimitExceededException("Too many profile updates.", 30))
                .when(rateLimiterService).checkProfileUpdateRateLimit(10L);

        mockMvc.perform(patch("/api/users/me")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Alex\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.errorCode").value("RATE_LIMIT_EXCEEDED"))
                .andExpect(jsonPath("$.secondsRemaining").value(30));

        verifyNoInteractions(userService);
    }

    @Test
    @DisplayName("PATCH /api/users/me returns 400 when malformed JSON or non-numeric yearOfStudy is sent")
    void patchMalformedPayloadReturns400() throws Exception {
        Authentication auth = authForUser(10L, "alex@example.com");

        mockMvc.perform(patch("/api/users/me")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"yearOfStudy\":\"not-a-number\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }
}

