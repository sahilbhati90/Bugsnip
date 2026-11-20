package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.TutorInteraction;
import com.company.Bugsnip.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TutorInteractionRepository extends JpaRepository<TutorInteraction, Long> {

    List<TutorInteraction> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<TutorInteraction> findFirstByUserIdAndLessonIdAndNodeIdOrderByCreatedAtDesc(
            Long userId, Long lessonId, String nodeId
    );

    void deleteByUserId(Long userId);

    void deleteByUser(User user);

    @Modifying
    @Query("DELETE FROM TutorInteraction t WHERE t.createdAt < :cutoff")
    int deleteOlderThan(@Param("cutoff") LocalDateTime cutoff);
}
