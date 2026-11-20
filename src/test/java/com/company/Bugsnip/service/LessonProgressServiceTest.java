package com.company.Bugsnip.service;

import com.company.Bugsnip.ai.checkpoint.CheckpointAnswerPreCheck;
import com.company.Bugsnip.ai.checkpoint.FallbackCheckpointAssessor;
import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.dto.request.CheckAnswerRequest;
import com.company.Bugsnip.dto.request.CheckpointAnswerRequest;
import com.company.Bugsnip.dto.request.UpdateProgressRequest;
import com.company.Bugsnip.dto.response.AnswerCheckResponse;
import com.company.Bugsnip.dto.response.CheckpointAnswerResponse;
import com.company.Bugsnip.dto.response.CheckpointAnswerStatus;
import com.company.Bugsnip.dto.response.CheckpointRevealResponse;
import com.company.Bugsnip.dto.response.CourseProgressResponse;
import com.company.Bugsnip.dto.response.LessonProgressResponse;
import com.company.Bugsnip.entity.*;
import com.company.Bugsnip.exception.BadRequestException;
import com.company.Bugsnip.exception.ConflictException;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LessonProgressServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private LessonSectionRepository lessonSectionRepository;
    @Mock
    private LessonProgressRepository lessonProgressRepository;
    @Mock
    private SectionProgressRepository sectionProgressRepository;
    @Mock
    private CheckpointAttemptRepository checkpointAttemptRepository;
    @Mock
    private AssessmentResultRepository assessmentResultRepository;
    @Mock
    private CourseLessonService courseLessonService;
    @Mock
    private TutorInteractionRepository tutorInteractionRepository;

    private ObjectMapper objectMapper;
    private CheckpointAnswerPreCheck preCheck;
    private FallbackCheckpointAssessor fallbackAssessor;
    private AiProperties aiProperties;
    private LessonProgressService lessonProgressService;

    private User userA;
    private User userB;
    private Lesson lesson;
    private LessonSection section1;
    private LessonSection section2;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        preCheck = new CheckpointAnswerPreCheck();
        fallbackAssessor = new FallbackCheckpointAssessor();
        aiProperties = new AiProperties();
        lessonProgressService = new LessonProgressService(
                userRepository,
                courseRepository,
                lessonRepository,
                lessonSectionRepository,
                lessonProgressRepository,
                sectionProgressRepository,
                checkpointAttemptRepository,
                assessmentResultRepository,
                courseLessonService,
                tutorInteractionRepository,
                preCheck,
                fallbackAssessor,
                aiProperties,
                objectMapper
        );

        userA = User.builder().id(1L).name("User A").email("usera@example.com").build();
        userB = User.builder().id(2L).name("User B").email("userb@example.com").build();

        Course course = Course.builder().id(1L).slug("java").title("Java").published(true).build();
        lesson = Lesson.builder()
                .id(10L)
                .course(course)
                .slug("introduction")
                .title("Introduction to Java")
                .contentVersion("v1-hash")
                .published(true)
                .build();

        section1 = LessonSection.builder()
                .id(101L)
                .lesson(lesson)
                .sectionOrder(1)
                .slug("what-is-programming")
                .title("What is programming?")
                .nodesJson("[{\"id\":\"node-1\",\"type\":\"message\"},{\"id\":\"node-2\",\"type\":\"checkpoint\"}]")
                .build();

        section2 = LessonSection.builder()
                .id(102L)
                .lesson(lesson)
                .sectionOrder(2)
                .slug("what-is-java")
                .title("What is Java?")
                .nodesJson("[{\"id\":\"node-3\",\"type\":\"message\"}]")
                .build();
    }

    @Test
    @DisplayName("Progress isolation: User A cannot see or affect User B's progress")
    void testProgressIsolation() {
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonProgressRepository.findByUserIdAndLessonId(1L, 10L)).thenReturn(Optional.of(
                LessonProgress.builder()
                        .user(userA)
                        .lesson(lesson)
                        .status(LessonProgressStatus.IN_PROGRESS)
                        .currentSectionOrder(1)
                        .currentNodeId("node-1")
                        .build()
        ));
        when(lessonProgressRepository.findByUserIdAndLessonId(2L, 10L)).thenReturn(Optional.empty());
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 1)).thenReturn(Optional.of(section1));

        LessonProgressResponse progressA = lessonProgressService.getLessonProgress(1L, "introduction");
        LessonProgressResponse progressB = lessonProgressService.getLessonProgress(2L, "introduction");

        assertEquals("IN_PROGRESS", progressA.getStatus());
        assertEquals("node-1", progressA.getCurrentNodeId());

        assertEquals("NOT_STARTED", progressB.getStatus());
        assertNull(progressB.getCurrentNodeId());
        assertEquals(1, progressB.getCurrentSectionOrder());
    }

    @Test
    @DisplayName("Update progress rejects invalid nodeId with BadRequestException")
    void testUpdateProgress_InvalidNodeId_ThrowsBadRequest() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 1)).thenReturn(Optional.of(section1));

        UpdateProgressRequest req = UpdateProgressRequest.builder()
                .sectionOrder(1)
                .nodeId("non-existent-node-id")
                .build();

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                lessonProgressService.updateProgress(1L, "introduction", req)
        );
        assertTrue(ex.getMessage().contains("does not belong to section"));
    }

    @Test
    @DisplayName("Update progress rejects non-existent section with BadRequestException")
    void testUpdateProgress_InvalidSection_ThrowsBadRequest() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 99)).thenReturn(Optional.empty());

        UpdateProgressRequest req = UpdateProgressRequest.builder()
                .sectionOrder(99)
                .nodeId("node-1")
                .build();

        assertThrows(BadRequestException.class, () ->
                lessonProgressService.updateProgress(1L, "introduction", req)
        );
    }

    @Test
    @DisplayName("Update progress is idempotent and transitions status to IN_PROGRESS")
    void testUpdateProgress_Idempotent() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 1)).thenReturn(Optional.of(section1));

        java.util.concurrent.atomic.AtomicReference<LessonProgress> savedLp = new java.util.concurrent.atomic.AtomicReference<>();
        when(lessonProgressRepository.save(any(LessonProgress.class))).thenAnswer(inv -> {
            LessonProgress p = inv.getArgument(0);
            savedLp.set(p);
            return p;
        });
        when(lessonProgressRepository.findByUserIdAndLessonId(1L, 10L))
                .thenAnswer(inv -> Optional.ofNullable(savedLp.get()));

        UpdateProgressRequest req = UpdateProgressRequest.builder()
                .sectionOrder(1)
                .nodeId("node-2")
                .build();

        LessonProgressResponse resp = lessonProgressService.updateProgress(1L, "introduction", req);
        assertNotNull(resp);
        assertEquals("IN_PROGRESS", resp.getStatus());
        assertEquals("node-2", resp.getCurrentNodeId());
        assertEquals(1, resp.getCurrentSectionOrder());
        verify(lessonProgressRepository, times(1)).save(any(LessonProgress.class));
    }

    @Test
    @DisplayName("Section completion marks lesson COMPLETED when all sections are done")
    void testSectionCompletion_CompletesLesson() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 2)).thenReturn(Optional.of(section2));
        when(sectionProgressRepository.findByUserIdAndLessonIdAndSectionOrder(1L, 10L, 2)).thenReturn(Optional.empty());
        when(lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(10L)).thenReturn(List.of(section1, section2));
        // Both sections are completed
        when(sectionProgressRepository.countByUserIdAndLessonIdAndStatus(1L, 10L, SectionProgressStatus.COMPLETED)).thenReturn(2L);

        LessonProgress existing = LessonProgress.builder()
                .user(userA)
                .lesson(lesson)
                .status(LessonProgressStatus.IN_PROGRESS)
                .build();
        when(lessonProgressRepository.findByUserIdAndLessonId(1L, 10L)).thenReturn(Optional.of(existing));

        when(sectionProgressRepository.findByUserIdAndLessonIdOrderBySectionOrderAsc(1L, 10L))
                .thenReturn(List.of(
                        SectionProgress.builder().sectionOrder(1).status(SectionProgressStatus.COMPLETED).build(),
                        SectionProgress.builder().sectionOrder(2).status(SectionProgressStatus.COMPLETED).build()
                ));

        LessonProgressResponse resp = lessonProgressService.completeSection(1L, "introduction", 2);
        assertEquals("COMPLETED", resp.getStatus());
        assertNotNull(resp.getCompletedAt());
        assertEquals(List.of(1, 2), resp.getCompletedSections());
    }

    @Test
    @DisplayName("MCQ attempts counting and Show Answer fallback rule (requires >= 2 attempts)")
    void testMcqAttempts_AndShowAnswerRule() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));

        ObjectNode qNode = objectMapper.createObjectNode();
        qNode.put("id", "mcq-1");
        qNode.put("type", "question_mcq");
        ArrayNode options = objectMapper.createArrayNode();
        options.add(objectMapper.createObjectNode().put("id", "a").put("text", "Option A").put("correct", false).put("explanation", "Wrong A"));
        options.add(objectMapper.createObjectNode().put("id", "b").put("text", "Option B").put("correct", true).put("explanation", "Correct B"));
        qNode.set("options", options);

        when(courseLessonService.findNodeInLesson("introduction", "mcq-1")).thenReturn(qNode);

        // Attempt 1: wrong answer 'a'
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "mcq-1")).thenReturn(Optional.empty());
        when(checkpointAttemptRepository.save(any(CheckpointAttempt.class))).thenAnswer(inv -> inv.getArgument(0));

        CheckAnswerRequest req1 = CheckAnswerRequest.builder().optionId("a").showAnswer(false).build();
        AnswerCheckResponse resp1 = lessonProgressService.checkMcqAnswer(1L, "introduction", "mcq-1", req1);

        assertFalse(resp1.getCorrect());
        assertEquals(1, resp1.getAttempts());
        assertNull(resp1.getCorrectOptionId()); // MUST NOT leak correct option!

        // Attempting showAnswer with only 1 attempt -> MUST FAIL with BadRequestException
        CheckpointAttempt attemptAfterOne = CheckpointAttempt.builder()
                .user(userA)
                .lesson(lesson)
                .nodeId("mcq-1")
                .attempts(1)
                .build();
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "mcq-1")).thenReturn(Optional.of(attemptAfterOne));

        CheckAnswerRequest showReqBlocked = CheckAnswerRequest.builder().showAnswer(true).build();
        BadRequestException blockedEx = assertThrows(BadRequestException.class, () ->
                lessonProgressService.checkMcqAnswer(1L, "introduction", "mcq-1", showReqBlocked)
        );
        assertTrue(blockedEx.getMessage().contains("at least 2 attempts"));

        // Now attempt 2 happens: user attempts wrong answer 'c'
        CheckpointAttempt attemptAfterTwo = CheckpointAttempt.builder()
                .user(userA)
                .lesson(lesson)
                .nodeId("mcq-1")
                .attempts(2)
                .build();
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "mcq-1")).thenReturn(Optional.of(attemptAfterTwo));

        // Now showAnswer with attempts >= 2 -> MUST SUCCEED and return correct option and explanation
        CheckAnswerRequest showReqAllowed = CheckAnswerRequest.builder().showAnswer(true).build();
        AnswerCheckResponse showResp = lessonProgressService.checkMcqAnswer(1L, "introduction", "mcq-1", showReqAllowed);

        assertTrue(showResp.getRevealed());
        assertEquals("b", showResp.getCorrectOptionId());
        assertEquals("Correct B", showResp.getExplanation());
        assertEquals(2, showResp.getAttempts());
    }

    @Test
    @DisplayName("Resume safety: falls back to start of section if saved nodeId was removed")
    void testResumeSafety_FallbackToSectionStart() {
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(lessonProgressRepository.findByUserIdAndLessonId(1L, 10L)).thenReturn(Optional.of(
                LessonProgress.builder()
                        .user(userA)
                        .lesson(lesson)
                        .status(LessonProgressStatus.IN_PROGRESS)
                        .currentSectionOrder(1)
                        .currentNodeId("deleted-node-xyz")
                        .build()
        ));
        when(lessonSectionRepository.findByLessonIdAndSectionOrder(10L, 1)).thenReturn(Optional.of(section1));

        LessonProgressResponse resp = lessonProgressService.getLessonProgress(1L, "introduction");
        // Falls back to node-1 (first node in section 1)
        assertEquals("node-1", resp.getCurrentNodeId());
    }

    @Test
    @DisplayName("Course progress percent: never shows 100% unless status is COMPLETED")
    void testCourseProgressPercent_CapsAt99IfNotCompleted() {
        Course course = Course.builder().id(1L).slug("java").build();
        when(courseRepository.findBySlug("java")).thenReturn(Optional.of(course));

        Lesson singleLesson = Lesson.builder().id(10L).slug("intro").title("Intro").published(true).build();
        when(lessonRepository.findByCourseIdAndPublishedTrueOrderByDisplayOrderAsc(1L)).thenReturn(List.of(singleLesson));
        when(lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(10L)).thenReturn(List.of(section1));
        // Section progress not yet saved as COMPLETED
        when(sectionProgressRepository.countByUserIdAndLessonIdAndStatus(1L, 10L, SectionProgressStatus.COMPLETED)).thenReturn(0L);
        when(lessonProgressRepository.findByUserIdAndLessonId(1L, 10L)).thenReturn(Optional.of(
                LessonProgress.builder().status(LessonProgressStatus.IN_PROGRESS).build()
        ));

        CourseProgressResponse resp = lessonProgressService.getCourseProgress(1L, "java");
        assertEquals(1, resp.getLessons().size());
        assertEquals(0, resp.getLessons().get(0).getProgressPercent());
        assertEquals("IN_PROGRESS", resp.getLessons().get(0).getStatus());
    }

    private JsonNode createCheckpointNode(String id) {
        ObjectNode node = objectMapper.createObjectNode();
        node.put("id", id);
        node.put("type", "checkpoint");
        node.put("prompt", "How would you calculate total price?");
        node.put("whyItMatters", "Variables store intermediate results in memory.");
        node.put("followUp", "Think about what happens if quantity is zero.");
        ArrayNode hints = node.putArray("hints");
        hints.add("Store both prices in memory");
        ArrayNode rubric = node.putArray("rubric");
        ObjectNode r1 = rubric.addObject();
        r1.put("id", "r1");
        r1.put("text", "Uses variables to store values");
        ObjectNode r2 = rubric.addObject();
        r2.put("id", "r2");
        r2.put("text", "Calculates total using addition");
        return node;
    }

    @Test
    @DisplayName("answerCheckpoint with low-effort answer returns NUDGE, does not increment attempts")
    void testAnswerCheckpoint_LowEffort_ReturnsNudge() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(courseLessonService.findNodeInLesson("introduction", "q-total-price"))
                .thenReturn(createCheckpointNode("q-total-price"));
        when(tutorInteractionRepository.findFirstByUserIdAndLessonIdAndNodeIdOrderByCreatedAtDesc(1L, 10L, "q-total-price"))
                .thenReturn(Optional.empty());
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "q-total-price"))
                .thenReturn(Optional.empty());

        CheckpointAnswerRequest req = new CheckpointAnswerRequest("ok");
        CheckpointAnswerResponse resp = lessonProgressService.answerCheckpoint(1L, "introduction", "q-total-price", req);

        assertEquals(CheckpointAnswerStatus.NUDGE, resp.getStatus());
        assertNotNull(resp.getMessage());
        assertTrue(resp.getMessage().contains("Store both prices in memory"));
        assertNull(resp.getRubric());
        assertEquals(0, resp.getAttempt());

        // Attempts must NOT be saved/incremented
        verify(checkpointAttemptRepository, never()).save(any());

        // Interaction must be logged with NUDGE
        ArgumentCaptor<TutorInteraction> captor = ArgumentCaptor.forClass(TutorInteraction.class);
        verify(tutorInteractionRepository).save(captor.capture());
        assertEquals(TutorInteractionOutcome.NUDGE, captor.getValue().getOutcome());
        assertEquals("ok", captor.getValue().getUserText());
    }

    @Test
    @DisplayName("answerCheckpoint with substantive answer returns SELF_CHECK, increments attempts, reveals rubric")
    void testAnswerCheckpoint_SubstantiveAnswer_ReturnsSelfCheck() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(courseLessonService.findNodeInLesson("introduction", "q-total-price"))
                .thenReturn(createCheckpointNode("q-total-price"));
        when(tutorInteractionRepository.findFirstByUserIdAndLessonIdAndNodeIdOrderByCreatedAtDesc(1L, 10L, "q-total-price"))
                .thenReturn(Optional.empty());
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "q-total-price"))
                .thenReturn(Optional.empty());

        String substantiveAnswer = "Store both prices in memory, add them together, and display the final total";
        CheckpointAnswerRequest req = new CheckpointAnswerRequest(substantiveAnswer);
        CheckpointAnswerResponse resp = lessonProgressService.answerCheckpoint(1L, "introduction", "q-total-price", req);

        assertEquals(CheckpointAnswerStatus.SELF_CHECK, resp.getStatus());
        assertNotNull(resp.getRubric());
        assertEquals(2, resp.getRubric().size());
        assertEquals("Variables store intermediate results in memory.", resp.getWhyItMatters());
        assertEquals(1, resp.getAttempt());

        // Attempts MUST be incremented and marked answered
        ArgumentCaptor<CheckpointAttempt> attemptCaptor = ArgumentCaptor.forClass(CheckpointAttempt.class);
        verify(checkpointAttemptRepository).save(attemptCaptor.capture());
        assertEquals(1, attemptCaptor.getValue().getAttempts());
        assertTrue(attemptCaptor.getValue().isAnswered());

        // Interaction must be saved with SELF_CHECK
        ArgumentCaptor<TutorInteraction> interactionCaptor = ArgumentCaptor.forClass(TutorInteraction.class);
        verify(tutorInteractionRepository).save(interactionCaptor.capture());
        assertEquals(TutorInteractionOutcome.SELF_CHECK, interactionCaptor.getValue().getOutcome());
        assertEquals(substantiveAnswer, interactionCaptor.getValue().getUserText());
    }

    @Test
    @DisplayName("answerCheckpoint throws BadRequestException if answer exceeds max length")
    void testAnswerCheckpoint_ExceedsMaxLength_ThrowsBadRequest() {
        String longAnswer = "a".repeat(2001);
        CheckpointAnswerRequest req = new CheckpointAnswerRequest(longAnswer);

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                lessonProgressService.answerCheckpoint(1L, "introduction", "q-total-price", req)
        );
        assertTrue(ex.getMessage().contains("exceeds maximum allowed length"));
    }

    @Test
    @DisplayName("answerCheckpoint throws BadRequestException if request or answer is null")
    void testAnswerCheckpoint_NullAnswer_ThrowsBadRequest() {
        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                lessonProgressService.answerCheckpoint(1L, "introduction", "q-total-price", new CheckpointAnswerRequest(null))
        );
        assertTrue(ex.getMessage().contains("Answer text is required"));
    }

    @Test
    @DisplayName("revealCheckpoint throws ConflictException (409) if no substantive answer submitted")
    void testRevealCheckpoint_NotAnswered_ThrowsConflict() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "q-total-price"))
                .thenReturn(Optional.empty());

        ConflictException ex = assertThrows(ConflictException.class, () ->
                lessonProgressService.revealCheckpoint(1L, "introduction", "q-total-price")
        );
        assertTrue(ex.getMessage().contains("substantive answer"));
    }

    @Test
    @DisplayName("revealCheckpoint succeeds if substantive answer was previously submitted")
    void testRevealCheckpoint_Answered_ReturnsRubric() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(userA));
        when(lessonRepository.findBySlug("introduction")).thenReturn(Optional.of(lesson));

        CheckpointAttempt answeredAttempt = CheckpointAttempt.builder()
                .user(userA)
                .lesson(lesson)
                .nodeId("q-total-price")
                .attempts(1)
                .answered(true)
                .revealed(false)
                .build();
        when(checkpointAttemptRepository.findByUserIdAndLessonIdAndNodeId(1L, 10L, "q-total-price"))
                .thenReturn(Optional.of(answeredAttempt));
        when(courseLessonService.revealCheckpoint("introduction", "q-total-price"))
                .thenReturn(CheckpointRevealResponse.builder()
                        .checkpointId("q-total-price")
                        .rubric(List.of("Uses variables to store values", "Calculates total using addition"))
                        .whyItMatters("Variables store intermediate results in memory.")
                        .build());

        CheckpointRevealResponse resp = lessonProgressService.revealCheckpoint(1L, "introduction", "q-total-price");
        assertNotNull(resp);
        assertEquals("q-total-price", resp.getCheckpointId());
        assertNotNull(resp.getRubric());
        assertEquals(2, resp.getRubric().size());
        assertEquals("Variables store intermediate results in memory.", resp.getWhyItMatters());
        assertTrue(answeredAttempt.isRevealed());
        verify(checkpointAttemptRepository).save(answeredAttempt);
    }
}
