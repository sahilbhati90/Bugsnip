package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, Long> {
    Optional<Lesson> findByCourseSlugAndSlug(String courseSlug, String slug);
    Optional<Lesson> findBySlug(String slug);
    List<Lesson> findByCourseIdAndPublishedTrueOrderByDisplayOrderAsc(Long courseId);

    @Query("SELECT l FROM Lesson l JOIN FETCH l.course c WHERE c.slug = :courseSlug AND l.slug = :lessonSlug")
    Optional<Lesson> findByCourseSlugAndLessonSlugWithCourse(
            @Param("courseSlug") String courseSlug,
            @Param("lessonSlug") String lessonSlug
    );
}
