package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.request.AssessmentSubmitRequest;
import com.company.Bugsnip.dto.request.CheckAnswerRequest;
import com.company.Bugsnip.dto.response.AnswerCheckResponse;
import com.company.Bugsnip.dto.response.AssessmentResponse;
import com.company.Bugsnip.dto.response.AssessmentSubmitResponse;
import com.company.Bugsnip.dto.response.CheckpointHintsResponse;
import com.company.Bugsnip.dto.response.CheckpointRevealResponse;
import com.company.Bugsnip.dto.response.DoubtAnswerResponse;
import com.company.Bugsnip.dto.response.LessonSectionDetailResponse;
import com.company.Bugsnip.service.CourseLessonService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lessons")
@RequiredArgsConstructor
public class LessonController {

    private final CourseLessonService courseLessonService;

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
     * Reveal open checkpoint rubric and author explanation on demand.
     * @deprecated Phase 4 replaces this with AI assessment.
     */
    @Deprecated
    @GetMapping("/{lessonSlug}/checkpoints/{checkpointId}/reveal")
    public ResponseEntity<CheckpointRevealResponse> revealCheckpoint(
            @PathVariable String lessonSlug,
            @PathVariable String checkpointId
    ) {
        return ResponseEntity.ok(courseLessonService.revealCheckpoint(lessonSlug, checkpointId));
    }

    /**
     * Fetch sequential hints for an open checkpoint question.
     */
    @GetMapping("/{lessonSlug}/checkpoints/{checkpointId}/hints")
    public ResponseEntity<CheckpointHintsResponse> getCheckpointHints(
            @PathVariable String lessonSlug,
            @PathVariable String checkpointId
    ) {
        return ResponseEntity.ok(courseLessonService.getCheckpointHints(lessonSlug, checkpointId));
    }

    /**
     * Check multiple choice question answer.
     */
    @PostMapping("/{lessonSlug}/mcq/{questionId}/check")
    public ResponseEntity<AnswerCheckResponse> checkMcqAnswer(
            @PathVariable String lessonSlug,
            @PathVariable String questionId,
            @Valid @RequestBody CheckAnswerRequest request
    ) {
        return ResponseEntity.ok(courseLessonService.checkMcqAnswer(lessonSlug, questionId, request.getOptionId()));
    }

    /**
     * Fetch scripted answer for a doubt chip.
     */
    @GetMapping("/{lessonSlug}/doubts/{chipId}")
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
     * Check individual assessment question answer.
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
     * Submit full assessment for server-side scoring & score band calculation.
     */
    @PostMapping("/{lessonSlug}/assessment/submit")
    public ResponseEntity<AssessmentSubmitResponse> submitAssessment(
            @PathVariable String lessonSlug,
            @Valid @RequestBody AssessmentSubmitRequest request
    ) {
        return ResponseEntity.ok(courseLessonService.submitAssessment(lessonSlug, request.getAnswers()));
    }
}
