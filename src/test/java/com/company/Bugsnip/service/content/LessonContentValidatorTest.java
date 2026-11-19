package com.company.Bugsnip.service.content;

import com.company.Bugsnip.exception.ContentValidationException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.InputStream;

import static org.junit.jupiter.api.Assertions.*;

class LessonContentValidatorTest {

    private LessonContentValidator validator;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        validator = new LessonContentValidator();
        objectMapper = new ObjectMapper();
    }

    private JsonNode loadJson(String path) throws Exception {
        try (InputStream is = getClass().getResourceAsStream(path)) {
            assertNotNull(is, "Resource not found: " + path);
            return objectMapper.readTree(is);
        }
    }

    @Test
    @DisplayName("Valid introduction.json file passes validation without exception")
    void testValidIntroductionFile() throws Exception {
        JsonNode root = loadJson("/content/courses/java/introduction.json");
        assertDoesNotThrow(() -> validator.validate("introduction.json", root));
    }

    @Test
    @DisplayName("Valid variables-and-datatypes.json file passes validation without exception")
    void testValidVariablesFile() throws Exception {
        JsonNode root = loadJson("/content/courses/java/variables-and-datatypes.json");
        assertDoesNotThrow(() -> validator.validate("variables-and-datatypes.json", root));
    }

    @Test
    @DisplayName("Rejects file when duplicate node id is present")
    void testRejectDuplicateNodeId() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "dup-id", "type": "message", "text": "First" },
                { "id": "dup-id", "type": "message", "text": "Second" }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-dup.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("test-dup.json"));
        assertTrue(ex.getMessage().contains("dup-id"));
    }

    @Test
    @DisplayName("Rejects file when unknown node type is used")
    void testRejectUnknownNodeType() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "node-1", "type": "flying_carpet", "text": "Magic" }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-type.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("unknown node type 'flying_carpet'"));
    }

    @Test
    @DisplayName("Rejects file when visualType is not in allowed list")
    void testRejectUnknownVisualType() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "node-vis", "type": "visual", "visualType": "unsupported_diagram", "props": {} }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-vis.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("unknown visualType 'unsupported_diagram'"));
    }

    @Test
    @DisplayName("Rejects checkpoint without rubric")
    void testRejectCheckpointWithoutRubric() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "cp-1", "type": "checkpoint", "prompt": "Explain variables." }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-cp.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("checkpoint requires non-empty rubric array"));
    }

    @Test
    @DisplayName("Rejects doubt_gate without chips")
    void testRejectDoubtGateWithoutChips() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "gate-1", "type": "doubt_gate", "nextLabel": "Next", "chips": [] }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-gate.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("doubt_gate requires non-empty chips array"));
    }

    @Test
    @DisplayName("Rejects question_mcq with multiple or zero correct options")
    void testRejectInvalidMcqCorrectCount() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                {
                  "id": "mcq-1",
                  "type": "question_mcq",
                  "prompt": "What is Java?",
                  "options": [
                    { "id": "a", "text": "Lang 1", "correct": true, "explanation": "ok" },
                    { "id": "b", "text": "Lang 2", "correct": true, "explanation": "also ok" }
                  ]
                }
              ]
            }
          ]
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-mcq.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("must have exactly 1 correct option, found 2"));
    }

    @Test
    @DisplayName("Rejects file with empty sections array")
    void testRejectEmptySections() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": []
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-empty-sec.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("sections must be a non-empty array"));
    }

    @Test
    @DisplayName("Rejects file with schemaVersion != 1")
    void testRejectInvalidSchemaVersion() {
        String json = """
        {
          "schemaVersion": 2,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "sections": []
        }
        """;
        ContentValidationException ex = assertThrows(ContentValidationException.class, () -> {
            validator.validate("test-schema.json", objectMapper.readTree(json));
        });
        assertTrue(ex.getMessage().contains("schemaVersion must be 1"));
    }
}
