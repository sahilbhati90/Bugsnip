package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.SubmissionDetailResponse;
import com.company.Bugsnip.dto.response.UserSubmissionResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.ProblemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@RequiredArgsConstructor
public class SubmissionController {

    private final ProblemService problemService;

    @GetMapping
    public ResponseEntity<List<UserSubmissionResponse>> getMySubmissions(Authentication authentication) {
        Long userId = resolveAuthenticatedUserId(authentication);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        List<UserSubmissionResponse> response = problemService.getAllUserSubmissions(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubmissionDetailResponse> getSubmission(
            @PathVariable Long id,
            Authentication authentication
    ) {
        Long userId = resolveAuthenticatedUserId(authentication);
        SubmissionDetailResponse response = problemService.getSubmissionDetail(id, userId);
        return ResponseEntity.ok(response);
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

