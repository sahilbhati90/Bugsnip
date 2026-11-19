package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.CheckpointAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CheckpointAttemptRepository extends JpaRepository<CheckpointAttempt, Long> {

    Optional<CheckpointAttempt> findByUserIdAndLessonIdAndNodeId(Long userId, Long lessonId, String nodeId);

    @Query("SELECT ca FROM CheckpointAttempt ca JOIN ca.lesson l WHERE ca.user.id = :userId AND l.slug = :lessonSlug AND ca.nodeId = :nodeId")
    Optional<CheckpointAttempt> findByUserIdAndLessonSlugAndNodeId(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug,
            @Param("nodeId") String nodeId
    );

    @Query("SELECT ca FROM CheckpointAttempt ca JOIN ca.lesson l WHERE ca.user.id = :userId AND l.slug = :lessonSlug")
    List<CheckpointAttempt> findByUserIdAndLessonSlug(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug
    );

    List<CheckpointAttempt> findByUserIdAndLessonId(Long userId, Long lessonId);
}
