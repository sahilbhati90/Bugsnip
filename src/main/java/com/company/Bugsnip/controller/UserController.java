package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.RateLimiterService;
import com.company.Bugsnip.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
