package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.AssessmentResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssessmentResultRepository extends JpaRepository<AssessmentResult, Long> {

    List<AssessmentResult> findByUserIdAndLessonIdOrderByCreatedAtDesc(Long userId, Long lessonId);

    Optional<AssessmentResult> findFirstByUserIdAndLessonIdOrderByCreatedAtDesc(Long userId, Long lessonId);

    Optional<AssessmentResult> findFirstByUserIdAndLessonIdOrderByScoreDesc(Long userId, Long lessonId);

    @Query("SELECT ar FROM AssessmentResult ar JOIN ar.lesson l WHERE ar.user.id = :userId AND l.slug = :lessonSlug ORDER BY ar.createdAt DESC")
    List<AssessmentResult> findByUserIdAndLessonSlugOrderByCreatedAtDesc(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug
    );

    @Query("SELECT ar FROM AssessmentResult ar JOIN ar.lesson l WHERE ar.user.id = :userId AND l.slug = :lessonSlug ORDER BY ar.createdAt DESC LIMIT 1")
    Optional<AssessmentResult> findLatestByUserIdAndLessonSlug(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug
    );

    @Query("SELECT ar FROM AssessmentResult ar JOIN ar.lesson l WHERE ar.user.id = :userId AND l.slug = :lessonSlug ORDER BY ar.score DESC LIMIT 1")
    Optional<AssessmentResult> findBestByUserIdAndLessonSlug(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug
    );
}
