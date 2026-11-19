package com.company.Bugsnip.service.content;

import com.company.Bugsnip.exception.ContentValidationException;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class LessonContentValidator {

    public static final Set<String> ALLOWED_NODE_TYPES = Set.of(
            "message",
            "media",
            "visual",
            "checkpoint",
            "question_mcq",
            "doubt_gate"
    );

    public static final Set<String> ALLOWED_VISUAL_TYPES = Set.of(
            "steps",
            "flow",
            "code",
            "table",
            "jdk-jre-jvm",
            "pipeline",
            "annotated-code",
            "myth-fact",
            "assign",
            "reject",
            "boxes"
    );

    public void validate(String fileName, JsonNode root) {
        if (root == null || !root.isObject()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': Root must be a JSON object");
        }

        // 1. schemaVersion check
        if (!root.has("schemaVersion") || root.get("schemaVersion").asInt() != 1) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': schemaVersion must be 1");
        }

        // 2. Metadata fields
        requireNonEmptyText(root, "courseSlug", fileName, null);
        requireNonEmptyText(root, "lessonSlug", fileName, null);
        requireNonEmptyText(root, "title", fileName, null);

        if (!root.has("displayOrder") || !root.get("displayOrder").isNumber()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': displayOrder must be a valid number");
        }

        // 3. Sections check
        JsonNode sectionsNode = root.get("sections");
        if (sectionsNode == null || !sectionsNode.isArray() || sectionsNode.isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': sections must be a non-empty array");
        }

        Set<String> seenNodeIds = new HashSet<>();
        Set<Integer> seenSectionOrders = new HashSet<>();

        for (int i = 0; i < sectionsNode.size(); i++) {
            JsonNode section = sectionsNode.get(i);
            String sectionContext = "sections[" + i + "]";

            if (!section.has("sectionOrder") || !section.get("sectionOrder").isNumber()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' at " + sectionContext + ": sectionOrder must be a number");
            }
            int sectionOrder = section.get("sectionOrder").asInt();
            if (!seenSectionOrders.add(sectionOrder)) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "': duplicate sectionOrder " + sectionOrder);
            }

            requireNonEmptyText(section, "slug", fileName, sectionContext);
            requireNonEmptyText(section, "title", fileName, sectionContext);

            JsonNode nodes = section.get("nodes");
            if (nodes == null || !nodes.isArray() || nodes.isEmpty()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' at " + sectionContext + ": nodes array cannot be empty");
            }

            for (int j = 0; j < nodes.size(); j++) {
                JsonNode node = nodes.get(j);
                validateNode(fileName, node, seenNodeIds, sectionContext + ".nodes[" + j + "]");
            }
        }

        // 4. Assessment validation (if present)
        if (root.has("assessment") && !root.get("assessment").isNull()) {
            validateAssessment(fileName, root.get("assessment"), seenNodeIds);
        }
    }

    private void validateNode(String fileName, JsonNode node, Set<String> seenNodeIds, String context) {
        if (!node.has("id") || !node.get("id").isTextual() || node.get("id").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' at " + context + ": node id is required and must be a non-empty string");
        }

        String nodeId = node.get("id").asText().trim();
        if (!seenNodeIds.add(nodeId)) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': duplicate node id '" + nodeId + "'");
        }

        if (!node.has("type") || !node.get("type").isTextual()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': node type is required");
        }

        String nodeType = node.get("type").asText();
        if (!ALLOWED_NODE_TYPES.contains(nodeType)) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': unknown node type '" + nodeType + "'");
        }

        switch (nodeType) {
            case "message" -> validateMessageNode(fileName, nodeId, node);
            case "media" -> validateStandaloneMediaNode(fileName, nodeId, node);
            case "visual" -> validateVisualNode(fileName, nodeId, node);
            case "checkpoint" -> validateCheckpointNode(fileName, nodeId, node);
            case "question_mcq" -> validateQuestionMcqNode(fileName, nodeId, node);
            case "doubt_gate" -> validateDoubtGateNode(fileName, nodeId, node);
        }
    }

    private void validateMessageNode(String fileName, String nodeId, JsonNode node) {
        if (!node.has("text") || !node.get("text").isTextual() || node.get("text").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': message node requires non-empty text");
        }

        if (node.has("media") && !node.get("media").isNull()) {
            validateMediaObject(fileName, nodeId, node.get("media"));
        }

        if (node.has("pauseAfterMs")) {
            int pause = node.get("pauseAfterMs").asInt();
            if (pause < 0 || pause > 5000) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': pauseAfterMs must be between 0 and 5000");
            }
        }
    }

    private void validateStandaloneMediaNode(String fileName, String nodeId, JsonNode node) {
        if (!node.has("media") || !node.get("media").isObject()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': media node requires a media object");
        }
        validateMediaObject(fileName, nodeId, node.get("media"));
    }

    private void validateMediaObject(String fileName, String nodeId, JsonNode media) {
        if (!media.has("src") || !media.get("src").isTextual() || media.get("src").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': media requires src");
        }
        if (!media.has("alt") || !media.get("alt").isTextual() || media.get("alt").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': media requires alt text");
        }
        if (!media.has("width") || media.get("width").asInt() <= 0) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': media width must be > 0");
        }
        if (!media.has("height") || media.get("height").asInt() <= 0) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': media height must be > 0");
        }
    }

    private void validateVisualNode(String fileName, String nodeId, JsonNode node) {
        if (!node.has("visualType") || !node.get("visualType").isTextual()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': visual node requires visualType");
        }
        String visualType = node.get("visualType").asText();
        if (!ALLOWED_VISUAL_TYPES.contains(visualType)) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': unknown visualType '" + visualType + "'");
        }
        if (!node.has("props") || !node.get("props").isObject()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': visual node requires a props object");
        }
    }

    private void validateCheckpointNode(String fileName, String nodeId, JsonNode node) {
        if (!node.has("prompt") || !node.get("prompt").isTextual() || node.get("prompt").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': checkpoint requires non-empty prompt");
        }

        JsonNode rubric = node.get("rubric");
        if (rubric == null || !rubric.isArray() || rubric.isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': checkpoint requires non-empty rubric array");
        }

        for (int i = 0; i < rubric.size(); i++) {
            JsonNode item = rubric.get(i);
            if (!item.has("id") || !item.has("text") || item.get("text").asText().trim().isEmpty()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': rubric item requires id and text");
            }
        }
    }

    private void validateQuestionMcqNode(String fileName, String nodeId, JsonNode node) {
        if (!node.has("prompt") || !node.get("prompt").isTextual() || node.get("prompt").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': question_mcq requires non-empty prompt");
        }

        JsonNode options = node.get("options");
        if (options == null || !options.isArray() || options.size() < 2) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': question_mcq requires at least 2 options");
        }

        int correctCount = 0;
        for (int i = 0; i < options.size(); i++) {
            JsonNode opt = options.get(i);
            if (!opt.has("id") || !opt.has("text") || opt.get("text").asText().trim().isEmpty()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': options must have id and text");
            }
            if (!opt.has("correct") || !opt.get("correct").isBoolean()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': options must specify boolean 'correct'");
            }
            if (!opt.has("explanation") || !opt.get("explanation").isTextual()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': options must specify 'explanation'");
            }
            if (opt.get("correct").asBoolean()) {
                correctCount++;
            }
        }

        if (correctCount != 1) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': question_mcq must have exactly 1 correct option, found " + correctCount);
        }
    }

    private void validateDoubtGateNode(String fileName, String nodeId, JsonNode node) {
        JsonNode chips = node.get("chips");
        if (chips == null || !chips.isArray() || chips.isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': doubt_gate requires non-empty chips array");
        }

        for (int i = 0; i < chips.size(); i++) {
            JsonNode chip = chips.get(i);
            if (!chip.has("id") || !chip.has("label") || !chip.has("answer") ||
                    chip.get("label").asText().trim().isEmpty() || chip.get("answer").asText().trim().isEmpty()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': chip must have id, label and answer");
            }
        }

        if (!node.has("nextLabel") || !node.get("nextLabel").isTextual() || node.get("nextLabel").asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "' for node id '" + nodeId + "': doubt_gate requires nextLabel");
        }
    }

    private void validateAssessment(String fileName, JsonNode assessment, Set<String> seenNodeIds) {
        if (!assessment.has("id") || !assessment.get("id").isTextual()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': assessment requires id");
        }
        String assessmentId = assessment.get("id").asText().trim();
        if (!seenNodeIds.add(assessmentId)) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': duplicate node id '" + assessmentId + "' in assessment");
        }

        requireNonEmptyText(assessment, "title", fileName, "assessment");

        if (!assessment.has("passScore") || !assessment.get("passScore").isNumber() || assessment.get("passScore").asInt() <= 0) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': assessment passScore must be > 0");
        }

        JsonNode questions = assessment.get("questions");
        if (questions == null || !questions.isArray() || questions.isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "': assessment questions must be non-empty");
        }

        for (int i = 0; i < questions.size(); i++) {
            JsonNode q = questions.get(i);
            if (!q.has("id") || !q.get("id").isTextual()) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "': assessment question missing id");
            }
            String qId = q.get("id").asText().trim();
            if (!seenNodeIds.add(qId)) {
                throw new ContentValidationException("Validation failed in file '" + fileName + "': duplicate node id '" + qId + "' in assessment");
            }
            validateQuestionMcqNode(fileName, qId, q);
        }
    }

    private void requireNonEmptyText(JsonNode node, String field, String fileName, String context) {
        String ctx = (context != null ? " at " + context : "");
        if (!node.has(field) || !node.get(field).isTextual() || node.get(field).asText().trim().isEmpty()) {
            throw new ContentValidationException("Validation failed in file '" + fileName + "'" + ctx + ": " + field + " must be a non-empty string");
        }
    }
}
