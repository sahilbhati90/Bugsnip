package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.response.AnswerCheckResponse;
import com.company.Bugsnip.dto.response.AssessmentResponse;
import com.company.Bugsnip.dto.response.AssessmentSubmitResponse;
import com.company.Bugsnip.dto.response.CheckpointHintsResponse;
import com.company.Bugsnip.dto.response.CheckpointRevealResponse;
import com.company.Bugsnip.dto.response.CourseListResponse;
import com.company.Bugsnip.dto.response.DoubtAnswerResponse;
import com.company.Bugsnip.dto.response.LessonOutlineResponse;
import com.company.Bugsnip.dto.response.LessonSectionDetailResponse;
import com.company.Bugsnip.dto.response.LessonSummaryResponse;
import com.company.Bugsnip.dto.response.SectionSummaryResponse;
import com.company.Bugsnip.entity.Course;
import com.company.Bugsnip.entity.Lesson;
import com.company.Bugsnip.entity.LessonSection;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.CourseRepository;
import com.company.Bugsnip.repository.LessonRepository;
import com.company.Bugsnip.repository.LessonSectionRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CourseLessonService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final LessonSectionRepository lessonSectionRepository;
    private final ObjectMapper objectMapper;

    /**
     * Public course listing with lesson counts.
     */
    public List<CourseListResponse> getCourses() {
        List<Course> courses = courseRepository.findByPublishedTrueOrderByDisplayOrderAsc();
        List<CourseListResponse> result = new ArrayList<>();

        for (Course course : courses) {
            List<Lesson> lessons = lessonRepository.findByCourseIdAndPublishedTrueOrderByDisplayOrderAsc(course.getId());
            List<LessonSummaryResponse> lessonResponses = new ArrayList<>();

            for (Lesson lesson : lessons) {
                int sectionCount = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId()).size();
                lessonResponses.add(LessonSummaryResponse.builder()
                        .slug(lesson.getSlug())
                        .title(lesson.getTitle())
                        .displayOrder(lesson.getDisplayOrder())
                        .sectionCount(sectionCount)
                        .build());
            }

            result.add(CourseListResponse.builder()
                    .slug(course.getSlug())
                    .title(course.getTitle())
                    .description(course.getDescription())
                    .displayOrder(course.getDisplayOrder())
                    .lessons(lessonResponses)
                    .build());
        }

        return result;
    }

    /**
     * Lesson outline (requires auth). Never exposes assessment questions or hidden answers.
     */
    public LessonOutlineResponse getLessonOutline(String courseSlug, String lessonSlug) {
        Lesson lesson = lessonRepository.findByCourseSlugAndLessonSlugWithCourse(courseSlug, lessonSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found: " + lessonSlug + " in course " + courseSlug));

        if (!Boolean.TRUE.equals(lesson.getPublished()) || !Boolean.TRUE.equals(lesson.getCourse().getPublished())) {
            throw new ResourceNotFoundException("Lesson not found: " + lessonSlug);
        }

        List<LessonSection> sections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId());
        List<SectionSummaryResponse> sectionSummaries = sections.stream()
                .map(s -> SectionSummaryResponse.builder()
                        .sectionOrder(s.getSectionOrder())
                        .slug(s.getSlug())
                        .title(s.getTitle())
                        .build())
                .toList();

        boolean hasAssessment = lesson.getAssessmentJson() != null && !lesson.getAssessmentJson().isBlank();

        return LessonOutlineResponse.builder()
                .courseSlug(courseSlug)
                .lessonSlug(lessonSlug)
                .title(lesson.getTitle())
                .displayOrder(lesson.getDisplayOrder())
                .contentVersion(lesson.getContentVersion())
                .hasAssessment(hasAssessment)
                .sections(sectionSummaries)
                .build();
    }

    /**
     * Section details for lesson player (requires auth).
     * Hidden fields (rubrics, model answers, whyItMatters, hints, mcq correct/explanation, scripted doubt answers)
     * are strictly stripped and NEVER leaked in this response.
     */
    public LessonSectionDetailResponse getSectionDetail(String lessonSlug, Integer sectionOrder) {
        LessonSection section = lessonSectionRepository.findByLessonSlugAndSectionOrder(lessonSlug, sectionOrder)
                .orElseThrow(() -> new ResourceNotFoundException("Section " + sectionOrder + " not found in lesson: " + lessonSlug));

        Lesson lesson = section.getLesson();
        if (!Boolean.TRUE.equals(lesson.getPublished()) || !Boolean.TRUE.equals(lesson.getCourse().getPublished())) {
            throw new ResourceNotFoundException("Section not found in lesson: " + lessonSlug);
        }

        List<JsonNode> sanitizedNodes = sanitizeNodesForPlayer(section.getNodesJson());
        List<Object> nodes = sanitizedNodes.stream()
                .map(n -> objectMapper.convertValue(n, Object.class))
                .toList();

        return LessonSectionDetailResponse.builder()
                .lessonSlug(lessonSlug)
                .sectionOrder(section.getSectionOrder())
                .slug(section.getSlug())
                .title(section.getTitle())
                .nodes(nodes)
                .build();
    }

    /**
     * Open checkpoint reveal endpoint.
     * @deprecated Phase 4 replaces this with AI assessment.
     */
    @Deprecated
    public CheckpointRevealResponse revealCheckpoint(String lessonSlug, String checkpointId) {
        JsonNode node = findNodeInLesson(lessonSlug, checkpointId);
        if (!"checkpoint".equals(node.path("type").asText())) {
            throw new ResourceNotFoundException("Checkpoint not found: " + checkpointId);
        }

        List<Object> rubricItems = new ArrayList<>();
        if (node.has("rubric") && node.get("rubric").isArray()) {
            node.get("rubric").forEach(item -> rubricItems.add(objectMapper.convertValue(item, Object.class)));
        }

        String whyItMatters = node.has("whyItMatters") && !node.get("whyItMatters").isNull()
                ? node.get("whyItMatters").asText()
                : null;

        String followUp = node.has("followUp") && !node.get("followUp").isNull()
                ? node.get("followUp").asText()
                : null;

        return CheckpointRevealResponse.builder()
                .checkpointId(checkpointId)
                .rubric(rubricItems)
                .whyItMatters(whyItMatters)
                .followUp(followUp)
                .build();
    }

    /**
     * Open checkpoint hints endpoint.
     */
    public CheckpointHintsResponse getCheckpointHints(String lessonSlug, String checkpointId) {
        JsonNode node = findNodeInLesson(lessonSlug, checkpointId);
        if (!"checkpoint".equals(node.path("type").asText())) {
            throw new ResourceNotFoundException("Checkpoint not found: " + checkpointId);
        }

        List<String> hints = new ArrayList<>();
        if (node.has("hints") && node.get("hints").isArray()) {
            node.get("hints").forEach(h -> hints.add(h.asText()));
        }

        return CheckpointHintsResponse.builder()
                .checkpointId(checkpointId)
                .hints(hints)
                .build();
    }

    /**
     * MCQ answer check endpoint.
     */
    public AnswerCheckResponse checkMcqAnswer(String lessonSlug, String questionId, String optionId) {
        JsonNode node = findNodeInLesson(lessonSlug, questionId);
        if (!"question_mcq".equals(node.path("type").asText())) {
            throw new ResourceNotFoundException("MCQ Question not found: " + questionId);
        }

        JsonNode options = node.get("options");
        if (options != null && options.isArray()) {
            for (JsonNode opt : options) {
                if (opt.path("id").asText().equalsIgnoreCase(optionId)) {
                    return AnswerCheckResponse.builder()
                            .questionId(questionId)
                            .correct(opt.path("correct").asBoolean())
                            .explanation(opt.path("explanation").asText())
                            .build();
                }
            }
        }

        throw new ResourceNotFoundException("Option '" + optionId + "' not found for question: " + questionId);
    }

    /**
     * Doubt chip scripted answer endpoint.
     */
    public DoubtAnswerResponse getDoubtAnswer(String lessonSlug, String chipId) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        List<LessonSection> sections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId());

        for (LessonSection section : sections) {
            try {
                JsonNode nodes = objectMapper.readTree(section.getNodesJson());
                if (nodes.isArray()) {
                    for (JsonNode node : nodes) {
                        if ("doubt_gate".equals(node.path("type").asText()) && node.has("chips")) {
                            for (JsonNode chip : node.get("chips")) {
                                if (chip.path("id").asText().equals(chipId)) {
                                    return DoubtAnswerResponse.builder()
                                            .chipId(chipId)
                                            .answer(chip.path("answer").asText())
                                            .build();
                                }
                            }
                        }
                    }
                }
            } catch (JsonProcessingException e) {
                log.error("Failed parsing nodes JSON for section " + section.getId(), e);
            }
        }

        throw new ResourceNotFoundException("Doubt chip not found: " + chipId);
    }

    /**
     * Assessment questions (without correct/explanation).
     */
    public AssessmentResponse getAssessment(String lessonSlug) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        if (lesson.getAssessmentJson() == null || lesson.getAssessmentJson().isBlank()) {
            throw new ResourceNotFoundException("Assessment not found for lesson: " + lessonSlug);
        }

        try {
            JsonNode assessmentNode = objectMapper.readTree(lesson.getAssessmentJson());

            String id = assessmentNode.path("id").asText();
            String title = assessmentNode.path("title").asText();
            int passScore = assessmentNode.path("passScore").asInt();

            List<String> rules = new ArrayList<>();
            if (assessmentNode.has("rules")) {
                assessmentNode.get("rules").forEach(r -> rules.add(r.asText()));
            }

            List<Object> bands = new ArrayList<>();
            if (assessmentNode.has("bands")) {
                assessmentNode.get("bands").forEach(b -> bands.add(objectMapper.convertValue(b, Object.class)));
            }

            List<Object> sanitizedQuestions = new ArrayList<>();
            if (assessmentNode.has("questions") && assessmentNode.get("questions").isArray()) {
                for (JsonNode q : assessmentNode.get("questions")) {
                    ObjectNode sanitizedQ = q.deepCopy();
                    if (sanitizedQ.has("options") && sanitizedQ.get("options").isArray()) {
                        ArrayNode sanitizedOpts = objectMapper.createArrayNode();
                        for (JsonNode opt : sanitizedQ.get("options")) {
                            ObjectNode safeOpt = objectMapper.createObjectNode();
                            safeOpt.put("id", opt.path("id").asText());
                            safeOpt.put("text", opt.path("text").asText());
                            sanitizedOpts.add(safeOpt);
                        }
                        sanitizedQ.set("options", sanitizedOpts);
                    }
                    sanitizedQuestions.add(objectMapper.convertValue(sanitizedQ, Object.class));
                }
            }

            return AssessmentResponse.builder()
                    .id(id)
                    .title(title)
                    .passScore(passScore)
                    .rules(rules)
                    .bands(bands)
                    .questions(sanitizedQuestions)
                    .build();
        } catch (JsonProcessingException e) {
            log.error("Error parsing assessmentJson for lesson " + lessonSlug, e);
            throw new RuntimeException("Corrupt assessment data in database", e);
        }
    }

    /**
     * Assessment question answer check per question.
     */
    public AnswerCheckResponse checkAssessmentQuestion(String lessonSlug, String questionId, String optionId) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        if (lesson.getAssessmentJson() == null || lesson.getAssessmentJson().isBlank()) {
            throw new ResourceNotFoundException("Assessment not found for lesson: " + lessonSlug);
        }

        try {
            JsonNode assessmentNode = objectMapper.readTree(lesson.getAssessmentJson());
            JsonNode questions = assessmentNode.get("questions");
            if (questions != null && questions.isArray()) {
                for (JsonNode q : questions) {
                    if (q.path("id").asText().equals(questionId)) {
                        for (JsonNode opt : q.get("options")) {
                            if (opt.path("id").asText().equalsIgnoreCase(optionId)) {
                                return AnswerCheckResponse.builder()
                                        .questionId(questionId)
                                        .correct(opt.path("correct").asBoolean())
                                        .explanation(opt.path("explanation").asText())
                                        .build();
                            }
                        }
                        throw new ResourceNotFoundException("Option '" + optionId + "' not found for assessment question " + questionId);
                    }
                }
            }
        } catch (JsonProcessingException e) {
            log.error("Error parsing assessmentJson for lesson " + lessonSlug, e);
            throw new RuntimeException("Corrupt assessment data in database", e);
        }

        throw new ResourceNotFoundException("Assessment question not found: " + questionId);
    }

    /**
     * Server-side assessment scoring & band calculation.
     */
    public AssessmentSubmitResponse submitAssessment(String lessonSlug, Map<String, String> answers) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        if (lesson.getAssessmentJson() == null || lesson.getAssessmentJson().isBlank()) {
            throw new ResourceNotFoundException("Assessment not found for lesson: " + lessonSlug);
        }

        try {
            JsonNode assessmentNode = objectMapper.readTree(lesson.getAssessmentJson());
            int passScore = assessmentNode.path("passScore").asInt();
            JsonNode questions = assessmentNode.get("questions");
            int totalQuestions = (questions != null && questions.isArray()) ? questions.size() : 0;

            int score = 0;
            List<AssessmentSubmitResponse.QuestionResult> results = new ArrayList<>();

            if (questions != null && questions.isArray()) {
                for (JsonNode q : questions) {
                    String qId = q.path("id").asText();
                    String selectedOptId = answers.get(qId);
                    boolean isCorrect = false;
                    String explanation = "";

                    if (selectedOptId != null) {
                        for (JsonNode opt : q.get("options")) {
                            if (opt.path("id").asText().equalsIgnoreCase(selectedOptId)) {
                                isCorrect = opt.path("correct").asBoolean();
                                explanation = opt.path("explanation").asText();
                                break;
                            }
                        }
                    }

                    if (isCorrect) {
                        score++;
                    }

                    results.add(AssessmentSubmitResponse.QuestionResult.builder()
                            .questionId(qId)
                            .selectedOptionId(selectedOptId)
                            .correct(isCorrect)
                            .explanation(explanation)
                            .build());
                }
            }

            boolean passed = score >= passScore;

            // Determine scoring band
            JsonNode bestBand = null;
            if (assessmentNode.has("bands") && assessmentNode.get("bands").isArray()) {
                List<JsonNode> sortedBands = new ArrayList<>();
                assessmentNode.get("bands").forEach(sortedBands::add);
                sortedBands.sort(Comparator.comparingInt((JsonNode b) -> b.path("min").asInt()).reversed());

                for (JsonNode band : sortedBands) {
                    if (score >= band.path("min").asInt()) {
                        bestBand = band;
                        break;
                    }
                }
            }

            Object bestBandObj = bestBand != null ? objectMapper.convertValue(bestBand, Object.class) : null;

            return AssessmentSubmitResponse.builder()
                    .score(score)
                    .totalQuestions(totalQuestions)
                    .passed(passed)
                    .band(bestBandObj)
                    .results(results)
                    .build();
        } catch (JsonProcessingException e) {
            log.error("Error parsing assessmentJson for lesson " + lessonSlug, e);
            throw new RuntimeException("Corrupt assessment data in database", e);
        }
    }

    private Lesson getPublishedLesson(String lessonSlug) {
        Lesson lesson = lessonRepository.findBySlug(lessonSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found: " + lessonSlug));

        if (!Boolean.TRUE.equals(lesson.getPublished()) || !Boolean.TRUE.equals(lesson.getCourse().getPublished())) {
            throw new ResourceNotFoundException("Lesson not found: " + lessonSlug);
        }
        return lesson;
    }

    private JsonNode findNodeInLesson(String lessonSlug, String nodeId) {
        Lesson lesson = getPublishedLesson(lessonSlug);
        List<LessonSection> sections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(lesson.getId());

        for (LessonSection section : sections) {
            try {
                JsonNode nodes = objectMapper.readTree(section.getNodesJson());
                if (nodes.isArray()) {
                    for (JsonNode node : nodes) {
                        if (node.path("id").asText().equals(nodeId)) {
                            return node;
                        }
                    }
                }
            } catch (JsonProcessingException e) {
                log.error("Failed parsing nodes JSON for section " + section.getId(), e);
            }
        }

        throw new ResourceNotFoundException("Node not found: " + nodeId);
    }

    private List<JsonNode> sanitizeNodesForPlayer(String nodesJson) {
        List<JsonNode> sanitized = new ArrayList<>();
        try {
            JsonNode nodes = objectMapper.readTree(nodesJson);
            if (nodes.isArray()) {
                for (JsonNode rawNode : nodes) {
                    ObjectNode node = rawNode.deepCopy();
                    String type = node.path("type").asText();

                    switch (type) {
                        case "checkpoint" -> {
                            // Strip hidden fields: rubric, modelAnswer, whyItMatters, hints, followUp, commonWrong
                            node.remove("rubric");
                            node.remove("modelAnswer");
                            node.remove("whyItMatters");
                            node.remove("hints");
                            node.remove("followUp");
                            node.remove("commonWrong");
                        }
                        case "question_mcq" -> {
                            // Strip correct and explanation from options
                            if (node.has("options") && node.get("options").isArray()) {
                                ArrayNode safeOptions = objectMapper.createArrayNode();
                                for (JsonNode opt : node.get("options")) {
                                    ObjectNode safeOpt = objectMapper.createObjectNode();
                                    safeOpt.put("id", opt.path("id").asText());
                                    safeOpt.put("text", opt.path("text").asText());
                                    safeOptions.add(safeOpt);
                                }
                                node.set("options", safeOptions);
                            }
                        }
                        case "doubt_gate" -> {
                            // Strip answer from doubt chips
                            if (node.has("chips") && node.get("chips").isArray()) {
                                ArrayNode safeChips = objectMapper.createArrayNode();
                                for (JsonNode chip : node.get("chips")) {
                                    ObjectNode safeChip = objectMapper.createObjectNode();
                                    safeChip.put("id", chip.path("id").asText());
                                    safeChip.put("label", chip.path("label").asText());
                                    safeChips.add(safeChip);
                                }
                                node.set("chips", safeChips);
                            }
                        }
                    }
                    sanitized.add(node);
                }
            }
        } catch (JsonProcessingException e) {
            log.error("Failed parsing nodes JSON", e);
        }
        return sanitized;
    }
}
