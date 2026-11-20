package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.AssessmentSubmitRequest;
import com.company.Bugsnip.dto.request.CheckAnswerRequest;
import com.company.Bugsnip.dto.request.CheckpointAnswerRequest;
import com.company.Bugsnip.dto.request.UpdateProgressRequest;
import com.company.Bugsnip.dto.response.AnswerCheckResponse;
import com.company.Bugsnip.dto.response.AssessmentResponse;
import com.company.Bugsnip.dto.response.AssessmentSubmitResponse;
import com.company.Bugsnip.dto.response.CheckpointAnswerResponse;
import com.company.Bugsnip.dto.response.CheckpointHintsResponse;
import com.company.Bugsnip.dto.response.CheckpointRevealResponse;
import com.company.Bugsnip.dto.response.DoubtAnswerResponse;
import com.company.Bugsnip.dto.response.LessonProgressResponse;
import com.company.Bugsnip.dto.response.LessonSectionDetailResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.CourseLessonService;
import com.company.Bugsnip.service.LessonProgressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lessons")
@RequiredArgsConstructor
public class LessonController {

    private final CourseLessonService courseLessonService;
    private final LessonProgressService lessonProgressService;

    /**
     * Section details for the lesson player (requires authentication).
     * Hidden fields (rubrics, model answers, whyItMatters, hints, MCQ correct/explanation, scripted answers)
     * are strictly stripped and never exposed.
     */
    @GetMapping("/{lessonSlug}/sections/{sectionOrder}")
    public ResponseEntity<LessonSectionDetailResponse> getSectionDetail(
            @PathVariable String lessonSlug,
            @PathVariable Integer sectionOrder
    ) {
        return ResponseEntity.ok(courseLessonService.getSectionDetail(lessonSlug, sectionOrder));
    }

    /**
     * Get user's progress for a lesson.
     */
    @GetMapping("/{lessonSlug}/progress")
    public ResponseEntity<LessonProgressResponse> getLessonProgress(
            @PathVariable String lessonSlug,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.getLessonProgress(userPrincipal.getId(), lessonSlug));
    }

    /**
     * Update user's progress (current section and node ID).
     * Accepts both PUT (standard fetch) and POST (navigator.sendBeacon during page unload).
     */
    @RequestMapping(value = "/{lessonSlug}/progress", method = {RequestMethod.PUT, RequestMethod.POST})
    public ResponseEntity<LessonProgressResponse> updateProgress(
            @PathVariable String lessonSlug,
            @Valid @RequestBody(required = false) UpdateProgressRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (request == null || request.getSectionOrder() == null || request.getNodeId() == null) {
            return ResponseEntity.ok(lessonProgressService.getLessonProgress(userPrincipal.getId(), lessonSlug));
        }
        return ResponseEntity.ok(lessonProgressService.updateProgress(userPrincipal.getId(), lessonSlug, request));
    }

    /**
     * Mark a section completed. When last section is completed, lesson status becomes COMPLETED.
     */
    @PostMapping("/{lessonSlug}/sections/{sectionOrder}/complete")
    public ResponseEntity<LessonProgressResponse> completeSection(
            @PathVariable String lessonSlug,
            @PathVariable Integer sectionOrder,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.completeSection(userPrincipal.getId(), lessonSlug, sectionOrder));
    }

    /**
     * Submit an answer for an open checkpoint.
     * Evaluates via pre-check heuristic and assessor seam (Phase 4a returns NUDGE or SELF_CHECK).
     */
    @PostMapping("/{lessonSlug}/checkpoints/{checkpointId}/answer")
    public ResponseEntity<CheckpointAnswerResponse> answerCheckpoint(
            @PathVariable String lessonSlug,
            @PathVariable String checkpointId,
            @RequestBody CheckpointAnswerRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.answerCheckpoint(userPrincipal.getId(), lessonSlug, checkpointId, request));
    }

    /**
     * Reveal open checkpoint rubric and author explanation on demand.
     * @deprecated Phase 4 replaces this with AI assessment.
     */
    @Deprecated
    @GetMapping("/{lessonSlug}/checkpoints/{checkpointId}/reveal")
    public ResponseEntity<CheckpointRevealResponse> revealCheckpoint(
            @PathVariable String lessonSlug,
            @PathVariable String checkpointId,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.revealCheckpoint(userPrincipal.getId(), lessonSlug, checkpointId));
    }

    /**
     * Fetch sequential hints for an open checkpoint question.
     */
    @GetMapping("/{lessonSlug}/checkpoints/{checkpointId}/hints")
    public ResponseEntity<CheckpointHintsResponse> getCheckpointHints(
            @PathVariable String lessonSlug,
            @PathVariable String checkpointId,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.getCheckpointHints(userPrincipal.getId(), lessonSlug, checkpointId));
    }

    /**
     * Check multiple choice question answer with attempts tracking and Show Answer fallback.
     */
    @PostMapping({ "/{lessonSlug}/mcq/{questionId}/check", "/{lessonSlug}/questions/{questionId}/check" })
    public ResponseEntity<AnswerCheckResponse> checkMcqAnswer(
            @PathVariable String lessonSlug,
            @PathVariable String questionId,
            @Valid @RequestBody CheckAnswerRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.checkMcqAnswer(userPrincipal.getId(), lessonSlug, questionId, request));
    }

    /**
     * Fetch scripted answer for a doubt chip.
     */
    @GetMapping({ "/{lessonSlug}/doubts/{chipId}", "/{lessonSlug}/doubts/{chipId}/answer" })
    public ResponseEntity<DoubtAnswerResponse> getDoubtAnswer(
            @PathVariable String lessonSlug,
            @PathVariable String chipId
    ) {
        return ResponseEntity.ok(courseLessonService.getDoubtAnswer(lessonSlug, chipId));
    }

    /**
     * Fetch chapter assessment questions (sanitized without correct/explanation).
     */
    @GetMapping("/{lessonSlug}/assessment")
    public ResponseEntity<AssessmentResponse> getAssessment(
            @PathVariable String lessonSlug
    ) {
        return ResponseEntity.ok(courseLessonService.getAssessment(lessonSlug));
    }

    /**
     * Check individual assessment question answer (stateless check).
     */
    @PostMapping("/{lessonSlug}/assessment/questions/{questionId}/check")
    public ResponseEntity<AnswerCheckResponse> checkAssessmentQuestion(
            @PathVariable String lessonSlug,
            @PathVariable String questionId,
            @Valid @RequestBody CheckAnswerRequest request
    ) {
        return ResponseEntity.ok(courseLessonService.checkAssessmentQuestion(lessonSlug, questionId, request.getOptionId()));
    }

    /**
     * Submit full assessment for server-side scoring & score band calculation,
     * persisting the submission in assessment_results.
     */
    @PostMapping("/{lessonSlug}/assessment/submit")
    public ResponseEntity<AssessmentSubmitResponse> submitAssessment(
            @PathVariable String lessonSlug,
            @Valid @RequestBody AssessmentSubmitRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(lessonProgressService.submitAssessment(userPrincipal.getId(), lessonSlug, request));
    }
}
