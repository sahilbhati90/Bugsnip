package com.company.Bugsnip.service.content;

import com.company.Bugsnip.entity.Course;
import com.company.Bugsnip.entity.Lesson;
import com.company.Bugsnip.entity.LessonSection;
import com.company.Bugsnip.repository.CourseRepository;
import com.company.Bugsnip.repository.LessonRepository;
import com.company.Bugsnip.repository.LessonSectionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class LessonContentLoader {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final LessonSectionRepository lessonSectionRepository;
    private final LessonContentValidator validator;
    private final ObjectMapper objectMapper;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void onStartup() {
        loadAll();
    }

    @Transactional
    public void loadAll() {
        try {
            PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
            Resource[] resources = resolver.getResources("classpath*:content/courses/*/*.json");

            if (resources.length == 0) {
                log.info("[LessonContentLoader] No lesson content files found under classpath:content/courses/*/*.json");
                return;
            }

            for (Resource resource : resources) {
                loadFromResource(resource);
            }
        } catch (Exception e) {
            log.error("[LessonContentLoader] Error loading lesson content files", e);
            throw new RuntimeException("Failed to load lesson content files: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void loadFromResource(Resource resource) {
        String filename = resource.getFilename();
        try (InputStream is = resource.getInputStream()) {
            byte[] bytes = is.readAllBytes();
            String rawJson = new String(bytes, StandardCharsets.UTF_8);
            String contentVersion = computeSha256(bytes);

            loadContent(filename, rawJson, contentVersion);
        } catch (Exception e) {
            log.error("[LessonContentLoader] Failed processing resource '{}': {}", filename, e.getMessage());
            throw new RuntimeException("Failed processing " + filename + ": " + e.getMessage(), e);
        }
    }

    @Transactional
    public Lesson loadContent(String filename, String rawJson, String contentVersion) {
        try {
            JsonNode root = objectMapper.readTree(rawJson);

            // 1. Validate
            validator.validate(filename, root);

            String courseSlug = root.get("courseSlug").asText().trim();
            String lessonSlug = root.get("lessonSlug").asText().trim();
            String title = root.get("title").asText().trim();
            int displayOrder = root.get("displayOrder").asInt();
            boolean published = !root.has("published") || root.get("published").asBoolean(true);

            String assessmentJson = null;
            if (root.has("assessment") && !root.get("assessment").isNull()) {
                assessmentJson = objectMapper.writeValueAsString(root.get("assessment"));
            }

            // 2. Find or create Course
            Course course = courseRepository.findBySlug(courseSlug).orElseGet(() -> {
                Course newCourse = Course.builder()
                        .slug(courseSlug)
                        .title(courseSlug.equalsIgnoreCase("java") ? "Java" : courseSlug)
                        .description(courseSlug.equalsIgnoreCase("java")
                                ? "Object-oriented programming, modern Java features, collections framework, and backend concurrency."
                                : "")
                        .displayOrder(1)
                        .published(true)
                        .build();
                return courseRepository.save(newCourse);
            });

            // 3. Check existing lesson
            Lesson existingLesson = lessonRepository.findByCourseSlugAndSlug(courseSlug, lessonSlug).orElse(null);

            if (existingLesson != null && contentVersion.equals(existingLesson.getContentVersion())) {
                log.info("[LessonContentLoader] Lesson '{}/{}' contentVersion [{}] unchanged, skipping upsert.",
                        courseSlug, lessonSlug, contentVersion);
                return existingLesson;
            }

            Lesson lesson = (existingLesson != null) ? existingLesson : Lesson.builder()
                    .course(course)
                    .slug(lessonSlug)
                    .build();

            lesson.setTitle(title);
            lesson.setDisplayOrder(displayOrder);
            lesson.setContentVersion(contentVersion);
            lesson.setPublished(published);
            lesson.setAssessmentJson(assessmentJson);

            Lesson savedLesson = lessonRepository.save(lesson);

            // 4. Update / upsert sections
            JsonNode sectionsNode = root.get("sections");
            List<LessonSection> existingSections = lessonSectionRepository.findByLessonIdOrderBySectionOrderAsc(savedLesson.getId());
            Map<Integer, LessonSection> sectionMap = new HashMap<>();
            for (LessonSection s : existingSections) {
                sectionMap.put(s.getSectionOrder(), s);
            }

            List<LessonSection> toSave = new ArrayList<>();
            for (int i = 0; i < sectionsNode.size(); i++) {
                JsonNode secNode = sectionsNode.get(i);
                int sectionOrder = secNode.get("sectionOrder").asInt();
                String secSlug = secNode.get("slug").asText().trim();
                String secTitle = secNode.get("title").asText().trim();
                String nodesJson = objectMapper.writeValueAsString(secNode.get("nodes"));

                LessonSection section = sectionMap.remove(sectionOrder);
                if (section == null) {
                    section = LessonSection.builder()
                            .lesson(savedLesson)
                            .sectionOrder(sectionOrder)
                            .build();
                }

                section.setSlug(secSlug);
                section.setTitle(secTitle);
                section.setNodesJson(nodesJson);
                toSave.add(section);
            }

            // Remove any old sections no longer in the file
            if (!sectionMap.isEmpty()) {
                lessonSectionRepository.deleteAll(sectionMap.values());
            }

            lessonSectionRepository.saveAll(toSave);

            log.info("[LessonContentLoader] Successfully loaded/updated lesson '{}/{}' (version: {}) with {} sections.",
                    courseSlug, lessonSlug, contentVersion, toSave.size());

            return savedLesson;
        } catch (Exception e) {
            log.error("[LessonContentLoader] Failed to load content from '{}': {}", filename, e.getMessage());
            if (e instanceof RuntimeException re) {
                throw re;
            }
            throw new RuntimeException("Failed to load content from " + filename + ": " + e.getMessage(), e);
        }
    }

    private String computeSha256(byte[] data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data);
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }
}
