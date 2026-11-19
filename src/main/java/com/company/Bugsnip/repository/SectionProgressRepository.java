package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.SectionProgress;
import com.company.Bugsnip.entity.SectionProgressStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SectionProgressRepository extends JpaRepository<SectionProgress, Long> {

    Optional<SectionProgress> findByUserIdAndLessonIdAndSectionOrder(Long userId, Long lessonId, Integer sectionOrder);

    @Query("SELECT sp FROM SectionProgress sp JOIN sp.lesson l WHERE sp.user.id = :userId AND l.slug = :lessonSlug AND sp.sectionOrder = :sectionOrder")
    Optional<SectionProgress> findByUserIdAndLessonSlugAndSectionOrder(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug,
            @Param("sectionOrder") Integer sectionOrder
    );

    @Query("SELECT sp FROM SectionProgress sp JOIN sp.lesson l WHERE sp.user.id = :userId AND l.slug = :lessonSlug ORDER BY sp.sectionOrder ASC")
    List<SectionProgress> findByUserIdAndLessonSlugOrderBySectionOrderAsc(
            @Param("userId") Long userId,
            @Param("lessonSlug") String lessonSlug
    );

    List<SectionProgress> findByUserIdAndLessonIdOrderBySectionOrderAsc(Long userId, Long lessonId);

    long countByUserIdAndLessonIdAndStatus(Long userId, Long lessonId, SectionProgressStatus status);
}
