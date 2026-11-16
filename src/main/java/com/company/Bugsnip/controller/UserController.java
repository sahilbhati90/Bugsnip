package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.DeleteAccountRequest;
import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.request.UpdateSettingsRequest;
import com.company.Bugsnip.dto.response.UserDataExportResponse;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.dto.response.UserSettingsResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.RateLimiterService;
import com.company.Bugsnip.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final RateLimiterService rateLimiterService;

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(userService.getUserById(userId));
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserProfileResponse> getCurrentUserProfile(Authentication authentication) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(userService.getCurrentUserProfile(userId));
    }

    @PatchMapping("/users/me")
    public ResponseEntity<UserProfileResponse> updateCurrentUserProfile(
            Authentication authentication,
            @RequestBody UpdateProfileRequest request
    ) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        rateLimiterService.checkProfileUpdateRateLimit(userId);
        return ResponseEntity.ok(userService.updateCurrentUserProfile(userId, request));
    }

    @GetMapping("/users/me/settings")
    public ResponseEntity<UserSettingsResponse> getUserSettings(Authentication authentication) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(userService.getUserSettings(userId));
    }

    @PatchMapping("/users/me/settings")
    public ResponseEntity<UserSettingsResponse> updateUserSettings(
            Authentication authentication,
            @RequestBody UpdateSettingsRequest request
    ) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        rateLimiterService.checkSettingsUpdateRateLimit(userId);
        return ResponseEntity.ok(userService.updateUserSettings(userId, request));
    }

    @GetMapping("/users/me/export")
    public ResponseEntity<UserDataExportResponse> exportUserData(Authentication authentication) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserDataExportResponse exportData = userService.exportUserData(userId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bugsnip-data-export.json\"")
                .body(exportData);
    }

    @DeleteMapping("/users/me")
    public ResponseEntity<Void> deleteUserAccount(
            Authentication authentication,
            @Valid @RequestBody DeleteAccountRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        userService.deleteUserAccount(userId, request, httpRequest, httpResponse);
        return ResponseEntity.noContent().build();
    }

    private Long resolveAuthenticatedUserId(Authentication authentication) {
        Authentication effectiveAuth = authentication != null
                ? authentication
                : SecurityContextHolder.getContext().getAuthentication();

        if (effectiveAuth == null || !effectiveAuth.isAuthenticated()) {
            return null;
        }
        Object principal = effectiveAuth.getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal) {
            return userPrincipal.getId();
        }
        return null;
    }
}
