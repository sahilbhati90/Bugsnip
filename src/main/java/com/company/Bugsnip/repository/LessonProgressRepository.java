package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.LessonProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {

    Optional<LessonProgress> findByUserIdAndLessonId(Long userId, Long lessonId);

    @Query("SELECT lp FROM LessonProgress lp JOIN lp.lesson l WHERE lp.user.id = :userId AND l.slug = :lessonSlug")
    Optional<LessonProgress> findByUserIdAndLessonSlug(@Param("userId") Long userId, @Param("lessonSlug") String lessonSlug);

    @Query("SELECT lp FROM LessonProgress lp JOIN lp.lesson l JOIN l.course c WHERE lp.user.id = :userId AND c.slug = :courseSlug")
    List<LessonProgress> findByUserIdAndCourseSlug(@Param("userId") Long userId, @Param("courseSlug") String courseSlug);

    List<LessonProgress> findByUserId(Long userId);
}
