package com.company.Bugsnip.service;

import com.company.Bugsnip.ai.checkpoint.AssessmentRequest;
import com.company.Bugsnip.ai.checkpoint.AssessmentOutcome;
import com.company.Bugsnip.ai.checkpoint.CheckpointAnswerPreCheck;
import com.company.Bugsnip.ai.checkpoint.CheckpointAssessor;
import com.company.Bugsnip.ai.checkpoint.PreCheckResult;
import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.dto.request.AssessmentSubmitRequest;
import com.company.Bugsnip.dto.request.CheckAnswerRequest;
import com.company.Bugsnip.dto.request.CheckpointAnswerRequest;
import com.company.Bugsnip.dto.request.UpdateProgressRequest;
import com.company.Bugsnip.dto.response.AnswerCheckResponse;
import com.company.Bugsnip.dto.response.AssessmentSubmitResponse;
import com.company.Bugsnip.dto.response.AssessmentSummaryDto;
import com.company.Bugsnip.dto.response.CheckpointAnswerResponse;
import com.company.Bugsnip.dto.response.CheckpointAnswerStatus;
import com.company.Bugsnip.dto.response.CheckpointHintsResponse;
import com.company.Bugsnip.dto.response.CheckpointRevealResponse;
import com.company.Bugsnip.dto.response.CheckpointStateDto;
import com.company.Bugsnip.dto.response.CourseProgressResponse;
import com.company.Bugsnip.dto.response.LessonProgressOverviewDto;
import com.company.Bugsnip.dto.response.LessonProgressResponse;
import com.company.Bugsnip.entity.AssessmentResult;
import com.company.Bugsnip.entity.CheckpointAttempt;
import com.company.Bugsnip.entity.Course;
import com.company.Bugsnip.entity.Lesson;
import com.company.Bugsnip.entity.LessonProgress;
import com.company.Bugsnip.entity.LessonProgressStatus;
import com.company.Bugsnip.entity.LessonSection;
import com.company.Bugsnip.entity.SectionProgress;
import com.company.Bugsnip.entity.SectionProgressStatus;
import com.company.Bugsnip.entity.TutorInteraction;
import com.company.Bugsnip.entity.TutorInteractionOutcome;
import com.company.Bugsnip.entity.TutorInteractionType;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.BadRequestException;
import com.company.Bugsnip.exception.ConflictException;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.AssessmentResultRepository;
import com.company.Bugsnip.repository.CheckpointAttemptRepository;
import com.company.Bugsnip.repository.CourseRepository;
import com.company.Bugsnip.repository.LessonProgressRepository;
import com.company.Bugsnip.repository.LessonRepository;
import com.company.Bugsnip.repository.LessonSectionRepository;
import com.company.Bugsnip.repository.SectionProgressRepository;
import com.company.Bugsnip.repository.TutorInteractionRepository;
import com.company.Bugsnip.repository.UserRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class LessonProgressService {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final LessonSectionRepository lessonSectionRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final SectionProgressRepository sectionProgressRepository;
    private final CheckpointAttemptRepository checkpointAttemptRepository;
    private final AssessmentResultRepository assessmentResultRepository;
    private final CourseLessonService courseLessonService;
    private final TutorInteractionRepository tutorInteractionRepository;
    private final CheckpointAnswerPreCheck preCheck;
    private final CheckpointAssessor checkpointAssessor;
    private final AiProperties aiProperties;
    private final ObjectMapper objectMapper;

    /**
     * Retrieve the user's progress for a specific lesson with resume safety.
     */
    @Transactional(readOnly = true)
    public LessonProgressResponse getLessonProgress(Long userId, String lessonSlug) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        Optional<LessonProgress> lpOpt = lessonProgressRepository.findByUserIdAndLessonId(userId, lesson.getId());

        List<SectionProgress> sectionProgresses = sectionProgressRepository.findByUserIdAndLessonIdOrderBySectionOrderAsc(userId, lesson.getId());
        List<Integer> completedSections = sectionProgresses.stream()
                .filter(sp -> sp.getStatus() == SectionProgressStatus.COMPLETED)
                .map(SectionProgress::getSectionOrder)
                .toList();

        List<CheckpointAttempt> attempts = checkpointAttemptRepository.findByUserIdAndLessonId(userId, lesson.getId());
        Map<String, CheckpointStateDto> checkpointMap = new HashMap<>();
        for (CheckpointAttempt ca : attempts) {
            checkpointMap.put(ca.getNodeId(), CheckpointStateDto.builder()
                    .nodeId(ca.getNodeId())
                    .attempts(ca.getAttempts())
                    .answered(ca.isAnswered())
                    .correctFirstTry(ca.getCorrectFirstTry())
                    .revealed(ca.isRevealed())
                    .build());
        }

        AssessmentSummaryDto latestAssessment = assessmentResultRepository
                .findFirstByUserIdAndLessonIdOrderByCreatedAtDesc(userId, lesson.getId())
                .map(this::toAssessmentSummary)
                .orElse(null);

        AssessmentSummaryDto bestAssessment = assessmentResultRepository
                .findFirstByUserIdAndLessonIdOrderByScoreDesc(userId, lesson.getId())
                .map(this::toAssessmentSummary)
                .orElse(null);

        if (lpOpt.isEmpty()) {
            return LessonProgressResponse.builder()
                    .lessonSlug(lessonSlug)
                    .status(LessonProgressStatus.NOT_STARTED.name())
                    .currentSectionOrder(1)
                    .currentNodeId(null)
                    .contentVersion(lesson.getContentVersion())
                    .completedSections(completedSections)
                    .checkpoints(checkpointMap)
                    .latestAssessment(latestAssessment)
                    .bestAssessment(bestAssessment)
                    .build();
        }

        LessonProgress lp = lpOpt.get();
        Integer sectionOrder = lp.getCurrentSectionOrder() != null ? lp.getCurrentSectionOrder() : 1;
        String nodeId = lp.getCurrentNodeId();

        // Resume safety check: verify nodeId still exists in that section
        if (nodeId != null) {
            Optional<LessonSection> secOpt = lessonSectionRepository.findByLessonIdAndSectionOrder(lesson.getId(), sectionOrder);
            if (secOpt.isEmpty() || !checkNodeExistsInSection(secOpt.get().getNodesJson(), nodeId)) {
                // Node was deleted or content version changed; fallback to first node of section
                nodeId = getFirstNodeIdOfSection(secOpt.orElse(null));
            }
        }

        return LessonProgressResponse.builder()
                .lessonSlug(lessonSlug)
                .status(lp.getStatus().name())
                .currentSectionOrder(sectionOrder)
                .currentNodeId(nodeId)
                .contentVersion(lp.getContentVersionAtSave())
                .completedSections(completedSections)
                .checkpoints(checkpointMap)
                .latestAssessment(latestAssessment)
                .bestAssessment(bestAssessment)
                .completedAt(lp.getCompletedAt())
                .updatedAt(lp.getUpdatedAt())
                .build();
    }

    /**
     * Idempotently update current section and node ID.
     */
    @Transactional
    public LessonProgressResponse updateProgress(Long userId, String lessonSlug, UpdateProgressRequest request) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        // Validate section exists
        LessonSection section = lessonSectionRepository.findByLessonIdAndSectionOrder(lesson.getId(), request.getSectionOrder())
                .orElseThrow(() -> new BadRequestException("Section " + request.getSectionOrder() + " not found in lesson: " + lessonSlug));

        // Validate node exists in section
        if (!checkNodeExistsInSection(section.getNodesJson(), request.getNodeId())) {
            throw new BadRequestException("Node '" + request.getNodeId() + "' does not belong to section "
                    + request.getSectionOrder() + " of lesson: " + lessonSlug);
        }

        LessonProgress lp = lessonProgressRepository.findByUserIdAndLessonId(userId, lesson.getId())
                .orElseGet(() -> LessonProgress.builder()
                        .user(user)
                        .lesson(lesson)
                        .status(LessonProgressStatus.NOT_STARTED)
                        .build());

        lp.setCurrentSectionOrder(request.getSectionOrder());
        lp.setCurrentNodeId(request.getNodeId());
        lp.setContentVersionAtSave(lesson.getContentVersion());

        if (lp.getStatus() == LessonProgressStatus.NOT_STARTED) {
            lp.setStatus(LessonProgressStatus.IN_PROGRESS);
        }

        lessonProgressRepository.save(lp);
        return getLessonProgress(userId, lessonSlug);
    }

    /**
     * Mark a section completed. If all sections completed, mark lesson COMPLETED.
     */
    @Transactional
    public LessonProgressResponse completeSection(Long userId, String lessonSlug, Integer sectionOrder) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        // Validate section exists
        lessonSectionRepository.findByLessonIdAndSectionOrder(lesson.getId(), sectionOrder)
                .orElseThrow(() -> new ResourceNotFoundException("Section " + sectionOrder + " not found in lesson: " + lessonSlug));

        SectionProgress sp = sectionProgressRepository.findByUserIdAndLessonIdAndSectionOrder(userId, lesson.getId(), sectionOrder)
                .orElseGet(() -> SectionProgress.builder()
                        .user(user)
                        .lesson(lesson)
                        .sectionOrder(sectionOrder)
                        .build());

        sp.setStatus(SectionProgressStatus.COMPLETED);
        sp.setCompletedAt(LocalDateTime.now());
        sectionProgressRepository.save(sp);

        List<LessonSection> allSections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId());
        int totalSections = allSections.size();
        long completedCount = sectionProgressRepository.countByUserIdAndLessonIdAndStatus(
                userId, lesson.getId(), SectionProgressStatus.COMPLETED
        );

        LessonProgress lp = lessonProgressRepository.findByUserIdAndLessonId(userId, lesson.getId())
                .orElseGet(() -> LessonProgress.builder()
                        .user(user)
                        .lesson(lesson)
                        .status(LessonProgressStatus.IN_PROGRESS)
                        .build());

        if (completedCount >= totalSections && totalSections > 0) {
            lp.setStatus(LessonProgressStatus.COMPLETED);
            lp.setCompletedAt(LocalDateTime.now());
        } else if (lp.getStatus() == LessonProgressStatus.NOT_STARTED) {
            lp.setStatus(LessonProgressStatus.IN_PROGRESS);
        }
        lp.setContentVersionAtSave(lesson.getContentVersion());
        lessonProgressRepository.save(lp);

        return getLessonProgress(userId, lessonSlug);
    }

    /**
     * Get per-lesson progress and percentage for a course overview page.
     */
    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgress(Long userId, String courseSlug) {
        Course course = courseRepository.findBySlug(courseSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with slug: " + courseSlug));

        List<Lesson> lessons = lessonRepository.findByCourseIdAndPublishedTrueOrderByDisplayOrderAsc(course.getId());
        List<LessonProgressOverviewDto> overviewList = new ArrayList<>();

        for (Lesson lesson : lessons) {
            List<LessonSection> sections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId());
            int totalSections = sections.size();
            long completedCount = sectionProgressRepository.countByUserIdAndLessonIdAndStatus(
                    userId, lesson.getId(), SectionProgressStatus.COMPLETED
            );

            Optional<LessonProgress> lpOpt = lessonProgressRepository.findByUserIdAndLessonId(userId, lesson.getId());
            String status = lpOpt.map(lp -> lp.getStatus().name()).orElse(LessonProgressStatus.NOT_STARTED.name());

            if (completedCount >= totalSections && totalSections > 0) {
                status = LessonProgressStatus.COMPLETED.name();
            } else if (completedCount > 0 && LessonProgressStatus.NOT_STARTED.name().equals(status)) {
                status = LessonProgressStatus.IN_PROGRESS.name();
            }

            int percent = totalSections > 0 ? (int) Math.round(((double) completedCount / totalSections) * 100.0) : 0;
            // Never show 100% unless status is COMPLETED
            if (percent >= 100 && !LessonProgressStatus.COMPLETED.name().equals(status)) {
                percent = 99;
            }

            AssessmentSummaryDto latestAssessment = assessmentResultRepository
                    .findFirstByUserIdAndLessonIdOrderByCreatedAtDesc(userId, lesson.getId())
                    .map(this::toAssessmentSummary)
                    .orElse(null);

            AssessmentSummaryDto bestAssessment = assessmentResultRepository
                    .findFirstByUserIdAndLessonIdOrderByScoreDesc(userId, lesson.getId())
                    .map(this::toAssessmentSummary)
                    .orElse(null);

            overviewList.add(LessonProgressOverviewDto.builder()
                    .lessonSlug(lesson.getSlug())
                    .title(lesson.getTitle())
                    .status(status)
                    .totalSections(totalSections)
                    .completedSections((int) completedCount)
                    .progressPercent(percent)
                    .latestAssessment(latestAssessment)
                    .bestAssessment(bestAssessment)
                    .build());
        }

        return CourseProgressResponse.builder()
                .courseSlug(courseSlug)
                .lessons(overviewList)
                .build();
    }

    /**
     * Check MCQ answer with attempt counting and Show Answer fallback.
     */
    @Transactional
    public AnswerCheckResponse checkMcqAnswer(Long userId, String lessonSlug, String questionId, CheckAnswerRequest request) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        JsonNode qNode = courseLessonService.findNodeInLesson(lessonSlug, questionId);
        if (!"question_mcq".equals(qNode.path("type").asText())) {
            throw new ResourceNotFoundException("MCQ Question not found: " + questionId);
        }

        // Find correct option and selected option
        JsonNode options = qNode.get("options");
        if (options == null || !options.isArray()) {
            throw new ResourceNotFoundException("Question options not found for: " + questionId);
        }

        JsonNode correctOpt = null;
        JsonNode selectedOpt = null;

        for (JsonNode opt : options) {
            if (opt.path("correct").asBoolean()) {
                correctOpt = opt;
            }
            if (request.getOptionId() != null && opt.path("id").asText().equalsIgnoreCase(request.getOptionId())) {
                selectedOpt = opt;
            }
        }

        CheckpointAttempt attempt = checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(userId, lesson.getId(), questionId)
                .orElseGet(() -> CheckpointAttempt.builder()
                        .user(user)
                        .lesson(lesson)
                        .nodeId(questionId)
                        .attempts(0)
                        .answered(false)
                        .revealed(false)
                        .build());

        if (request.isShowAnswer()) {
            // Must have tried at least twice before Show Answer is permitted
            if (attempt.getAttempts() < 2) {
                throw new BadRequestException("Show Answer is only available after at least 2 attempts.");
            }

            attempt.setRevealed(true);
            attempt.setAnswered(true);
            checkpointAttemptRepository.save(attempt);

            return AnswerCheckResponse.builder()
                    .questionId(questionId)
                    .correct(false)
                    .correctOptionId(correctOpt != null ? correctOpt.path("id").asText() : null)
                    .explanation(correctOpt != null ? correctOpt.path("explanation").asText() : null)
                    .attempts(attempt.getAttempts())
                    .revealed(true)
                    .build();
        }

        // Increment attempts on every option submission
        attempt.setAttempts(attempt.getAttempts() + 1);

        if (selectedOpt == null) {
            throw new ResourceNotFoundException("Option '" + request.getOptionId() + "' not found for question: " + questionId);
        }

        boolean isCorrect = selectedOpt.path("correct").asBoolean();
        if (attempt.getAttempts() == 1) {
            attempt.setCorrectFirstTry(isCorrect);
        }
        if (isCorrect) {
            attempt.setAnswered(true);
        }
        checkpointAttemptRepository.save(attempt);

        return AnswerCheckResponse.builder()
                .questionId(questionId)
                .correct(isCorrect)
                .explanation(selectedOpt.path("explanation").asText())
                .attempts(attempt.getAttempts())
                .revealed(attempt.isRevealed())
                .build();
    }

    /**
     * Submit an open checkpoint answer. Validates answer length, runs heuristic pre-check,
     * updates attempts on substantive answers, invokes assessor seam, and persists interaction.
     */
    @Transactional
    public CheckpointAnswerResponse answerCheckpoint(
            Long userId,
            String lessonSlug,
            String checkpointId,
            CheckpointAnswerRequest request
    ) {
        if (request == null || request.getAnswer() == null) {
            throw new BadRequestException("Answer text is required.");
        }

        String rawAnswer = request.getAnswer();
        int maxLen = aiProperties != null && aiProperties.getSafety() != null
                ? aiProperties.getSafety().getMaxLearnerTextLength()
                : 2000;

        if (rawAnswer.trim().length() > maxLen) {
            throw new BadRequestException("Answer exceeds maximum allowed length of " + maxLen + " characters.");
        }

        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        JsonNode node = courseLessonService.findNodeInLesson(lessonSlug, checkpointId);
        if (node == null || !"checkpoint".equals(node.path("type").asText())) {
            throw new ResourceNotFoundException("Checkpoint not found: " + checkpointId);
        }

        // Get previous interaction for duplicate check
        Optional<TutorInteraction> prevInteraction = tutorInteractionRepository
                .findFirstByUserIdAndLessonIdAndNodeIdOrderByCreatedAtDesc(userId, lesson.getId(), checkpointId);
        String previousAnswer = prevInteraction.map(TutorInteraction::getUserText).orElse(null);

        // First hint if available
        String firstHint = null;
        if (node.has("hints") && node.get("hints").isArray() && !node.get("hints").isEmpty()) {
            firstHint = node.get("hints").get(0).asText();
        }

        PreCheckResult preCheckResult = preCheck.check(rawAnswer, previousAnswer, firstHint);

        CheckpointAttempt attempt = checkpointAttemptRepository
                .findByUserIdAndLessonIdAndNodeId(userId, lesson.getId(), checkpointId)
                .orElseGet(() -> CheckpointAttempt.builder()
                        .user(user)
                        .lesson(lesson)
                        .nodeId(checkpointId)
                        .attempts(0)
                        .answered(false)
                        .revealed(false)
                        .build());

        if (!preCheckResult.isPassed()) {
            // NUDGE: Do NOT increment attempts, do NOT mark answered, do NOT reveal rubric.
            TutorInteraction interaction = TutorInteraction.builder()
                    .user(user)
                    .lesson(lesson)
                    .nodeId(checkpointId)
                    .type(TutorInteractionType.CHECKPOINT)
                    .userText(rawAnswer)
                    .aiResponse(preCheckResult.getNudgeMessage())
                    .outcome(TutorInteractionOutcome.NUDGE)
                    .build();
            tutorInteractionRepository.save(interaction);

            return CheckpointAnswerResponse.builder()
                    .status(CheckpointAnswerStatus.NUDGE)
                    .message(preCheckResult.getNudgeMessage())
                    .attempt(attempt.getAttempts())
                    .build();
        }

        // Substantive answer: increment attempts and mark answered
        int newAttemptCount = attempt.getAttempts() + 1;
        attempt.setAttempts(newAttemptCount);
        attempt.setAnswered(true);
        checkpointAttemptRepository.save(attempt);

        // Assessor seam (Phase 4a: FallbackCheckpointAssessor)
        AssessmentRequest assessmentRequest = AssessmentRequest.builder()
                .userId(userId)
                .lessonSlug(lessonSlug)
                .checkpointId(checkpointId)
                .learnerAnswer(rawAnswer)
                .checkpointNode(node)
                .attempt(newAttemptCount)
                .build();

        AssessmentOutcome outcome = checkpointAssessor.assess(assessmentRequest);

        String rubricJson = null;
        if (outcome.getRubric() != null) {
            try {
                rubricJson = objectMapper.writeValueAsString(outcome.getRubric());
            } catch (JsonProcessingException e) {
                log.error("Failed to serialize rubric result", e);
            }
        }

        TutorInteraction interaction = TutorInteraction.builder()
                .user(user)
                .lesson(lesson)
                .nodeId(checkpointId)
                .type(TutorInteractionType.CHECKPOINT)
                .userText(rawAnswer)
                .rubricResult(rubricJson)
                .outcome(outcome.getInteractionOutcome() != null ? outcome.getInteractionOutcome() : TutorInteractionOutcome.SELF_CHECK)
                .promptTokens(outcome.getPromptTokens())
                .outputTokens(outcome.getOutputTokens())
                .latencyMs(outcome.getLatencyMs())
                .build();
        tutorInteractionRepository.save(interaction);

        return CheckpointAnswerResponse.builder()
                .status(outcome.getStatus())
                .message(outcome.getMessage())
                .rubric(outcome.getRubric())
                .results(outcome.getResults())
                .feedback(outcome.getFeedback())
                .whyItMatters(outcome.getWhyItMatters())
                .followUp(outcome.getFollowUp())
                .attempt(newAttemptCount)
                .build();
    }

    /**
     * Reveal open checkpoint and record attempt state.
     * Gated in Phase 4a: only permits reveal if user has already submitted a substantive answer.
     * @deprecated Phase 4 replaces this with AI assessment / answer flow.
     */
    @Deprecated
    @Transactional
    public CheckpointRevealResponse revealCheckpoint(Long userId, String lessonSlug, String checkpointId) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        CheckpointAttempt attempt = checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(userId, lesson.getId(), checkpointId)
                .orElse(null);

        if (attempt == null || !attempt.isAnswered()) {
            throw new ConflictException("Cannot reveal checkpoint rubric without submitting a substantive answer first.");
        }

        attempt.setRevealed(true);
        checkpointAttemptRepository.save(attempt);

        return courseLessonService.revealCheckpoint(lessonSlug, checkpointId);
    }

    /**
     * Get checkpoint hints and record attempt state.
     */
    @Transactional
    public CheckpointHintsResponse getCheckpointHints(Long userId, String lessonSlug, String checkpointId) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        CheckpointAttempt attempt = checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(userId, lesson.getId(), checkpointId)
                .orElseGet(() -> CheckpointAttempt.builder()
                        .user(user)
                        .lesson(lesson)
                        .nodeId(checkpointId)
                        .attempts(0)
                        .answered(false)
                        .revealed(false)
                        .build());

        checkpointAttemptRepository.save(attempt);
        return courseLessonService.getCheckpointHints(lessonSlug, checkpointId);
    }

    /**
     * Submit assessment, compute score, and record submission in assessment_results.
     */
    @Transactional
    public AssessmentSubmitResponse submitAssessment(Long userId, String lessonSlug, AssessmentSubmitRequest request) {
        User user = getUser(userId);
        Lesson lesson = getPublishedLesson(lessonSlug);

        AssessmentSubmitResponse response = courseLessonService.submitAssessment(lessonSlug, request.getAnswers());

        String breakdownJson = null;
        try {
            breakdownJson = objectMapper.writeValueAsString(response.getResults());
        } catch (JsonProcessingException e) {
            log.error("Failed serializing assessment breakdown", e);
        }

        AssessmentResult ar = AssessmentResult.builder()
                .user(user)
                .lesson(lesson)
                .score(response.getScore())
                .total(response.getTotalQuestions())
                .passed(Boolean.TRUE.equals(response.getPassed()))
                .band(response.getBand() != null ? response.getBand().toString() : "Completed")
                .breakdown(breakdownJson)
                .build();

        assessmentResultRepository.save(ar);
        return response;
    }

    // Helper methods

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
    }

    private Lesson getPublishedLesson(String lessonSlug) {
        return lessonRepository.findBySlug(lessonSlug)
                .filter(l -> Boolean.TRUE.equals(l.getPublished()))
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found with slug: " + lessonSlug));
    }

    private boolean checkNodeExistsInSection(String nodesJson, String nodeId) {
        if (nodesJson == null || nodesJson.isBlank()) return false;
        try {
            JsonNode nodes = objectMapper.readTree(nodesJson);
            if (nodes.isArray()) {
                for (JsonNode n : nodes) {
                    if (nodeId.equals(n.path("id").asText())) {
                        return true;
                    }
                }
            }
        } catch (JsonProcessingException e) {
            log.error("Failed parsing nodes JSON", e);
        }
        return false;
    }

    private String getFirstNodeIdOfSection(LessonSection section) {
        if (section == null || section.getNodesJson() == null) return null;
        try {
            JsonNode nodes = objectMapper.readTree(section.getNodesJson());
            if (nodes.isArray() && !nodes.isEmpty()) {
                return nodes.get(0).path("id").asText();
            }
        } catch (JsonProcessingException e) {
            log.error("Failed parsing nodes JSON", e);
        }
        return null;
    }

    private AssessmentSummaryDto toAssessmentSummary(AssessmentResult ar) {
        return AssessmentSummaryDto.builder()
                .score(ar.getScore())
                .total(ar.getTotal())
                .passed(ar.isPassed())
                .band(ar.getBand())
                .createdAt(ar.getCreatedAt())
                .build();
    }
}
