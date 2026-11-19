package com.company.Bugsnip.service.content;

import com.company.Bugsnip.entity.Course;
import com.company.Bugsnip.entity.Lesson;
import com.company.Bugsnip.entity.LessonSection;
import com.company.Bugsnip.repository.CourseRepository;
import com.company.Bugsnip.repository.LessonRepository;
import com.company.Bugsnip.repository.LessonSectionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LessonContentLoaderTest {

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private LessonRepository lessonRepository;

    @Mock
    private LessonSectionRepository lessonSectionRepository;

    @Spy
    private LessonContentValidator validator = new LessonContentValidator();

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private LessonContentLoader loader;

    @Test
    @DisplayName("Idempotent load: unchanged content skips upsert and does not duplicate rows")
    void testIdempotentSkipping() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample",
          "displayOrder": 1,
          "published": true,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1",
              "nodes": [
                { "id": "m1", "type": "message", "text": "Hello" },
                { "id": "g1", "type": "doubt_gate", "nextLabel": "Next", "chips": [
                  { "id": "c1", "label": "Q?", "answer": "A." }
                ]}
              ]
            }
          ]
        }
        """;

        Course mockCourse = Course.builder().id(1L).slug("java").title("Java").displayOrder(1).published(true).build();
        when(courseRepository.findBySlug("java")).thenReturn(Optional.of(mockCourse));

        String contentVersion = "version-abc-123";
        Lesson existingLesson = Lesson.builder()
                .id(10L)
                .course(mockCourse)
                .slug("sample")
                .title("Sample")
                .displayOrder(1)
                .contentVersion(contentVersion)
                .published(true)
                .build();

        when(lessonRepository.findByCourseSlugAndSlug("java", "sample")).thenReturn(Optional.of(existingLesson));

        // When loadContent runs with the same contentVersion
        Lesson result = loader.loadContent("sample.json", json, contentVersion);

        assertSame(existingLesson, result);
        verify(lessonRepository, never()).save(any());
        verify(lessonSectionRepository, never()).saveAll(any());
    }

    @Test
    @DisplayName("Content update: changed content updates lesson and sections")
    void testContentUpdateOnVersionChange() {
        String json = """
        {
          "schemaVersion": 1,
          "courseSlug": "java",
          "lessonSlug": "sample",
          "title": "Sample Updated Title",
          "displayOrder": 1,
          "published": true,
          "sections": [
            {
              "sectionOrder": 1,
              "slug": "sec-1",
              "title": "Sec 1 Updated",
              "nodes": [
                { "id": "m1", "type": "message", "text": "Hello Updated" },
                { "id": "g1", "type": "doubt_gate", "nextLabel": "Next", "chips": [
                  { "id": "c1", "label": "Q?", "answer": "A." }
                ]}
              ]
            }
          ]
        }
        """;

        Course mockCourse = Course.builder().id(1L).slug("java").title("Java").displayOrder(1).published(true).build();
        when(courseRepository.findBySlug("java")).thenReturn(Optional.of(mockCourse));

        Lesson existingLesson = Lesson.builder()
                .id(10L)
                .course(mockCourse)
                .slug("sample")
                .title("Sample Old")
                .displayOrder(1)
                .contentVersion("old-version")
                .published(true)
                .build();

        when(lessonRepository.findByCourseSlugAndSlug("java", "sample")).thenReturn(Optional.of(existingLesson));
        when(lessonRepository.save(any(Lesson.class))).thenAnswer(inv -> inv.getArgument(0));

        LessonSection existingSection = LessonSection.builder()
                .id(100L)
                .lesson(existingLesson)
                .sectionOrder(1)
                .slug("sec-1")
                .title("Sec 1 Old")
                .nodesJson("[]")
                .build();
        when(lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(10L))
                .thenReturn(new ArrayList<>(List.of(existingSection)));

        // When loadContent runs with a new contentVersion
        Lesson result = loader.loadContent("sample.json", json, "new-version-xyz");

        assertEquals("Sample Updated Title", result.getTitle());
        assertEquals("new-version-xyz", result.getContentVersion());
        verify(lessonRepository, times(1)).save(existingLesson);
        verify(lessonSectionRepository, times(1)).saveAll(any());
    }
}
