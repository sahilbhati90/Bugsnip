package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.*;
import com.company.Bugsnip.exception.ConflictException;
import com.company.Bugsnip.exception.GlobalExceptionHandler;
import com.company.Bugsnip.service.CourseLessonService;
import com.company.Bugsnip.service.LessonProgressService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class LessonApiControllerTest {

    @Mock
    private CourseLessonService courseLessonService;

    @Mock
    private LessonProgressService lessonProgressService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        CourseController courseController = new CourseController(courseLessonService);
        LessonController lessonController = new LessonController(courseLessonService, lessonProgressService);

        org.springframework.web.method.support.HandlerMethodArgumentResolver userPrincipalResolver =
                new org.springframework.web.method.support.HandlerMethodArgumentResolver() {
                    @Override
                    public boolean supportsParameter(org.springframework.core.MethodParameter parameter) {
                        return parameter.getParameterType().isAssignableFrom(com.company.Bugsnip.security.UserPrincipal.class);
                    }

                    @Override
                    public Object resolveArgument(org.springframework.core.MethodParameter parameter,
                                                  org.springframework.web.method.support.ModelAndViewContainer mavContainer,
                                                  org.springframework.web.context.request.NativeWebRequest webRequest,
                                                  org.springframework.web.bind.support.WebDataBinderFactory binderFactory) {
                        return new com.company.Bugsnip.security.UserPrincipal(
                                1L, "Test User", "test@example.com", "pass",
                                com.company.Bugsnip.entity.AuthProvider.LOCAL, null,
                                java.util.Collections.emptyList()
                        );
                    }
                };

        mockMvc = MockMvcBuilders.standaloneSetup(courseController, lessonController)
                .setCustomArgumentResolvers(userPrincipalResolver)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("GET /api/courses returns course list with lesson counts matching prototype")
    void testGetCourses() throws Exception {
        CourseListResponse course = CourseListResponse.builder()
                .slug("java")
                .title("Java")
                .description("Java course")
                .displayOrder(1)
                .lessons(List.of(
                        LessonSummaryResponse.builder().slug("introduction").title("Introduction to Java").displayOrder(1).sectionCount(9).build(),
                        LessonSummaryResponse.builder().slug("variables-and-datatypes").title("Variables and datatypes").displayOrder(2).sectionCount(3).build()
                ))
                .build();

        when(courseLessonService.getCourses()).thenReturn(List.of(course));

        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("java"))
                .andExpect(jsonPath("$[0].lessons[0].slug").value("introduction"))
                .andExpect(jsonPath("$[0].lessons[0].sectionCount").value(9))
                .andExpect(jsonPath("$[0].lessons[1].slug").value("variables-and-datatypes"))
                .andExpect(jsonPath("$[0].lessons[1].sectionCount").value(3));
    }

    @Test
    @DisplayName("GET /api/courses/{courseSlug}/lessons/{lessonSlug} returns outline and NEVER leaks assessment questions")
    void testGetLessonOutlineNeverExposesAssessmentQuestions() throws Exception {
        LessonOutlineResponse outline = LessonOutlineResponse.builder()
                .courseSlug("java")
                .lessonSlug("introduction")
                .title("Introduction to Java")
                .displayOrder(1)
                .contentVersion("v1-hash")
                .hasAssessment(true)
                .sections(List.of(
                        SectionSummaryResponse.builder().sectionOrder(1).slug("what-is-programming").title("What is programming?").build(),
                        SectionSummaryResponse.builder().sectionOrder(2).slug("what-is-java").title("What is Java?").build()
                ))
                .build();

        when(courseLessonService.getLessonOutline("java", "introduction")).thenReturn(outline);

        mockMvc.perform(get("/api/courses/java/lessons/introduction"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessonSlug").value("introduction"))
                .andExpect(jsonPath("$.hasAssessment").value(true))
                .andExpect(jsonPath("$.sections.length()").value(2))
                .andExpect(jsonPath("$.questions").doesNotExist())
                .andExpect(jsonPath("$.assessment").doesNotExist());
    }

    @Test
    @DisplayName("GET /api/lessons/{lessonSlug}/sections/{sectionOrder} NEVER leaks hidden fields")
    void testGetSectionDetailNeverLeaksHiddenFields() throws Exception {
        // Build sanitized mock nodes as returned by service
        ObjectNode cpNode = objectMapper.createObjectNode();
        cpNode.put("id", "q-total-price");
        cpNode.put("type", "checkpoint");
        cpNode.put("prompt", "What instructions would you give the computer?");
        cpNode.put("conceptTag", "programming-basics");
        cpNode.put("minAnswerLength", 10);
        // Note: rubric, modelAnswer, whyItMatters, hints, followUp are stripped by service

        ObjectNode mcqNode = objectMapper.createObjectNode();
        mcqNode.put("id", "q-java-meaning");
        mcqNode.put("type", "question_mcq");
        mcqNode.put("prompt", "Which statement best describes Java?");
        ArrayNode opts = objectMapper.createArrayNode();
        ObjectNode opt1 = objectMapper.createObjectNode();
        opt1.put("id", "a");
        opt1.put("text", "Option A text");
        // Note: correct and explanation are stripped by service
        opts.add(opt1);
        mcqNode.set("options", opts);

        ObjectNode gateNode = objectMapper.createObjectNode();
        gateNode.put("id", "gate-1");
        gateNode.put("type", "doubt_gate");
        gateNode.put("nextLabel", "No doubt, next section");
        gateNode.put("maxTurns", 5);
        ArrayNode chips = objectMapper.createArrayNode();
        ObjectNode chip1 = objectMapper.createObjectNode();
        chip1.put("id", "chip-1");
        chip1.put("label", "Why English is ambiguous?");
        // Note: answer is stripped by service
        chips.add(chip1);
        gateNode.set("chips", chips);

        LessonSectionDetailResponse sectionDetail = LessonSectionDetailResponse.builder()
                .lessonSlug("introduction")
                .sectionOrder(1)
                .slug("what-is-programming")
                .title("What is programming?")
                .nodes(List.of(
                        objectMapper.convertValue(cpNode, Object.class),
                        objectMapper.convertValue(mcqNode, Object.class),
                        objectMapper.convertValue(gateNode, Object.class)
                ))
                .build();

        when(courseLessonService.getSectionDetail("introduction", 1)).thenReturn(sectionDetail);

        mockMvc.perform(get("/api/lessons/introduction/sections/1"))
                .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print())
                .andExpect(status().isOk())
                // Checkpoint checks
                .andExpect(jsonPath("$.nodes[0].id").value("q-total-price"))
                .andExpect(jsonPath("$.nodes[0].prompt").exists())
                .andExpect(jsonPath("$.nodes[0].rubric").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].modelAnswer").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].whyItMatters").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].hints").doesNotExist())
                .andExpect(jsonPath("$.nodes[0].followUp").doesNotExist())
                // MCQ checks
                .andExpect(jsonPath("$.nodes[1].id").value("q-java-meaning"))
                .andExpect(jsonPath("$.nodes[1].options[0].id").value("a"))
                .andExpect(jsonPath("$.nodes[1].options[0].text").value("Option A text"))
                .andExpect(jsonPath("$.nodes[1].options[0].correct").doesNotExist())
                .andExpect(jsonPath("$.nodes[1].options[0].explanation").doesNotExist())
                // Doubt gate checks
                .andExpect(jsonPath("$.nodes[2].id").value("gate-1"))
                .andExpect(jsonPath("$.nodes[2].chips[0].id").value("chip-1"))
                .andExpect(jsonPath("$.nodes[2].chips[0].label").value("Why English is ambiguous?"))
                .andExpect(jsonPath("$.nodes[2].chips[0].answer").doesNotExist());
    }

    @Test
    @DisplayName("On-demand reveal endpoint returns checkpoint rubric and whyItMatters")
    void testRevealCheckpoint() throws Exception {
        ObjectNode r1 = objectMapper.createObjectNode();
        r1.put("id", "r1");
        r1.put("text", "store or note both prices");

        CheckpointRevealResponse response = CheckpointRevealResponse.builder()
                .checkpointId("q-total-price")
                .rubric(List.of(objectMapper.convertValue(r1, Object.class)))
                .whyItMatters("Breaking a problem into small steps.")
                .followUp("If a third product costs ₹200, which step changes?")
                .build();

        when(lessonProgressService.revealCheckpoint(1L, "introduction", "q-total-price")).thenReturn(response);

        mockMvc.perform(get("/api/lessons/introduction/checkpoints/q-total-price/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkpointId").value("q-total-price"))
                .andExpect(jsonPath("$.rubric[0].text").value("store or note both prices"))
                .andExpect(jsonPath("$.whyItMatters").value("Breaking a problem into small steps."));
    }

    @Test
    @DisplayName("On-demand hints endpoint returns sequential hints")
    void testGetCheckpointHints() throws Exception {
        CheckpointHintsResponse response = CheckpointHintsResponse.builder()
                .checkpointId("q-total-price")
                .hints(List.of("Hint 1", "Hint 2"))
                .build();

        when(lessonProgressService.getCheckpointHints(1L, "introduction", "q-total-price")).thenReturn(response);

        mockMvc.perform(get("/api/lessons/introduction/checkpoints/q-total-price/hints"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hints[0]").value("Hint 1"))
                .andExpect(jsonPath("$.hints[1]").value("Hint 2"));
    }

    @Test
    @DisplayName("MCQ check endpoint returns correct and explanation")
    void testCheckMcqAnswer() throws Exception {
        AnswerCheckResponse response = AnswerCheckResponse.builder()
                .questionId("q-java-meaning")
                .correct(true)
                .explanation("Right. It is used to build many kinds of software.")
                .build();

        when(lessonProgressService.checkMcqAnswer(eq(1L), eq("introduction"), eq("q-java-meaning"), any())).thenReturn(response);

        mockMvc.perform(post("/api/lessons/introduction/mcq/q-java-meaning/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"optionId\":\"b\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.explanation").value("Right. It is used to build many kinds of software."));
    }

    @Test
    @DisplayName("Doubt answer endpoint returns scripted answer")
    void testGetDoubtAnswer() throws Exception {
        DoubtAnswerResponse response = DoubtAnswerResponse.builder()
                .chipId("chip-1")
                .answer("English is ambiguous...")
                .build();

        when(courseLessonService.getDoubtAnswer("introduction", "chip-1")).thenReturn(response);

        mockMvc.perform(get("/api/lessons/introduction/doubts/chip-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.chipId").value("chip-1"))
                .andExpect(jsonPath("$.answer").value("English is ambiguous..."));
    }

    @Test
    @DisplayName("Assessment endpoint returns questions without correct or explanation")
    void testGetAssessmentSanitized() throws Exception {
        ObjectNode q1 = objectMapper.createObjectNode();
        q1.put("id", "fa-1");
        q1.put("prompt", "Who created Java?");
        ArrayNode opts = objectMapper.createArrayNode();
        ObjectNode o1 = objectMapper.createObjectNode();
        o1.put("id", "a");
        o1.put("text", "James Gosling");
        opts.add(o1);
        q1.set("options", opts);

        AssessmentResponse response = AssessmentResponse.builder()
                .id("final-assessment")
                .title("Final assessment")
                .passScore(7)
                .rules(List.of("Rule 1"))
                .bands(List.of())
                .questions(List.of(objectMapper.convertValue(q1, Object.class)))
                .build();

        when(courseLessonService.getAssessment("introduction")).thenReturn(response);

        mockMvc.perform(get("/api/lessons/introduction/assessment"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("final-assessment"))
                .andExpect(jsonPath("$.questions[0].options[0].correct").doesNotExist())
                .andExpect(jsonPath("$.questions[0].options[0].explanation").doesNotExist());
    }

    @Test
    @DisplayName("Assessment submit calculates score and returns band")
    void testSubmitAssessment() throws Exception {
        ObjectNode band = objectMapper.createObjectNode();
        band.put("min", 7);
        band.put("label", "Good");

        AssessmentSubmitResponse response = AssessmentSubmitResponse.builder()
                .score(8)
                .totalQuestions(10)
                .passed(true)
                .band(objectMapper.convertValue(band, Object.class))
                .results(List.of())
                .build();

        when(lessonProgressService.submitAssessment(eq(1L), eq("introduction"), any())).thenReturn(response);

        mockMvc.perform(post("/api/lessons/introduction/assessment/submit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{\"fa-1\":\"b\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(8))
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.band.label").value("Good"));
    }

    @Test
    @DisplayName("POST /api/lessons/{slug}/checkpoints/{id}/answer returns NUDGE on low-effort response")
    void testAnswerCheckpoint_Nudge() throws Exception {
        CheckpointAnswerResponse response = CheckpointAnswerResponse.builder()
                .status(CheckpointAnswerStatus.NUDGE)
                .message("Take a moment to describe what steps the computer should take.")
                .attempt(0)
                .build();

        when(lessonProgressService.answerCheckpoint(eq(1L), eq("introduction"), eq("q-total-price"), any()))
                .thenReturn(response);

        mockMvc.perform(post("/api/lessons/introduction/checkpoints/q-total-price/answer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"ok\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NUDGE"))
                .andExpect(jsonPath("$.message").value("Take a moment to describe what steps the computer should take."))
                .andExpect(jsonPath("$.rubric").doesNotExist())
                .andExpect(jsonPath("$.attempt").value(0));
    }

    @Test
    @DisplayName("POST /api/lessons/{slug}/checkpoints/{id}/answer returns SELF_CHECK and rubric on substantive response")
    void testAnswerCheckpoint_SelfCheck() throws Exception {
        RubricItemDto r1 = new RubricItemDto("r1", "Store both prices");
        CheckpointAnswerResponse response = CheckpointAnswerResponse.builder()
                .status(CheckpointAnswerStatus.SELF_CHECK)
                .rubric(List.of(r1))
                .whyItMatters("Variables hold numbers")
                .attempt(1)
                .build();

        when(lessonProgressService.answerCheckpoint(eq(1L), eq("introduction"), eq("q-total-price"), any()))
                .thenReturn(response);

        mockMvc.perform(post("/api/lessons/introduction/checkpoints/q-total-price/answer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\":\"Store both prices in memory and add them\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SELF_CHECK"))
                .andExpect(jsonPath("$.rubric[0].id").value("r1"))
                .andExpect(jsonPath("$.whyItMatters").value("Variables hold numbers"))
                .andExpect(jsonPath("$.attempt").value(1));
    }

    @Test
    @DisplayName("GET /api/lessons/{slug}/checkpoints/{id}/reveal returns 409 Conflict when not answered")
    void testRevealCheckpoint_ConflictWhenUnanswered() throws Exception {
        when(lessonProgressService.revealCheckpoint(1L, "introduction", "q-total-price"))
                .thenThrow(new ConflictException("Cannot reveal checkpoint rubric without submitting a substantive answer first."));

        mockMvc.perform(get("/api/lessons/introduction/checkpoints/q-total-price/reveal"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cannot reveal checkpoint rubric without submitting a substantive answer first."));
    }
}
