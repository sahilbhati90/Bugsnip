package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.CourseProgressResponse;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.LessonProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progress")
@RequiredArgsConstructor
public class CourseProgressController {

    private final LessonProgressService lessonProgressService;

    /**
     * Get course overview progress for the current authenticated user.
     */
    @GetMapping("/courses/{courseSlug}")
    public ResponseEntity<CourseProgressResponse> getCourseProgress(
            @PathVariable String courseSlug,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(lessonProgressService.getCourseProgress(userPrincipal.getId(), courseSlug));
    }
}
