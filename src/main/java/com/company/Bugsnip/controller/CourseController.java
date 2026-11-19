package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.CourseListResponse;
import com.company.Bugsnip.dto.response.LessonOutlineResponse;
import com.company.Bugsnip.service.CourseLessonService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseLessonService courseLessonService;

    /**
     * Public course listing.
     */
    @GetMapping
    public ResponseEntity<List<CourseListResponse>> getCourses() {
        return ResponseEntity.ok(courseLessonService.getCourses());
    }

    /**
     * Lesson metadata and section outline (requires authentication).
     */
    @GetMapping("/{courseSlug}/lessons/{lessonSlug}")
    public ResponseEntity<LessonOutlineResponse> getLessonOutline(
            @PathVariable String courseSlug,
            @PathVariable String lessonSlug
    ) {
        return ResponseEntity.ok(courseLessonService.getLessonOutline(courseSlug, lessonSlug));
    }
}
