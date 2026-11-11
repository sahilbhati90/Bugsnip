package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.RunCodeRequest;
import com.company.Bugsnip.dto.request.SubmitRequest;
import com.company.Bugsnip.dto.response.ProblemDetailResponse;
import com.company.Bugsnip.dto.response.ProblemSummaryResponse;
import com.company.Bugsnip.dto.response.RunCodeResponse;
import com.company.Bugsnip.dto.response.SubmissionSummaryResponse;
import com.company.Bugsnip.dto.response.SubmitResponse;
import com.company.Bugsnip.entity.Difficulty;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.ProblemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class ProblemController {

    private final ProblemService problemService;

    @GetMapping
    public ResponseEntity<List<ProblemSummaryResponse>> getProblems(
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String search
    ) {
        List<ProblemSummaryResponse> problems = problemService.getAllProblems(difficulty, tag, search);
        return ResponseEntity.ok(problems);
    }

    @GetMapping("/{slug}")
    public ResponseEntity<ProblemDetailResponse> getProblem(@PathVariable String slug) {
        ProblemDetailResponse problem = problemService.getProblemBySlug(slug);
        return ResponseEntity.ok(problem);
    }

    @PostMapping("/{slug}/run")
    public ResponseEntity<RunCodeResponse> runCode(
            @PathVariable String slug,
            @Valid @RequestBody RunCodeRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        Long userId = userPrincipal != null ? userPrincipal.getId() : null;
        RunCodeResponse response = problemService.runCode(slug, request, userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{slug}/submit")
    public ResponseEntity<SubmitResponse> submitCode(
            @PathVariable String slug,
            @Valid @RequestBody SubmitRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        Long userId = userPrincipal != null ? userPrincipal.getId() : null;
        SubmitResponse response = problemService.submitCode(slug, request, userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{slug}/submissions")
    public ResponseEntity<List<SubmissionSummaryResponse>> getUserSubmissions(
            @PathVariable String slug,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        Long userId = userPrincipal != null ? userPrincipal.getId() : null;
        List<SubmissionSummaryResponse> submissions = problemService.getUserSubmissions(slug, userId);
        return ResponseEntity.ok(submissions);
    }
}
