package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.SubmissionDetailResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.ProblemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/submissions")
@RequiredArgsConstructor
public class SubmissionController {

    private final ProblemService problemService;

    @GetMapping("/{id}")
    public ResponseEntity<SubmissionDetailResponse> getSubmission(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        Long userId = userPrincipal != null ? userPrincipal.getId() : null;
        SubmissionDetailResponse response = problemService.getSubmissionDetail(id, userId);
        return ResponseEntity.ok(response);
    }
}

