package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.LessonSection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LessonSectionRepository extends JpaRepository<LessonSection, Long> {
    List<LessonSection> findByLessonIdOrderBySectionOrderAsc(Long lessonId);
    Optional<LessonSection> findByLessonIdAndSectionOrder(Long lessonId, Integer sectionOrder);
    Optional<LessonSection> findByLessonIdAndSlug(Long lessonId, String slug);

    @Query("SELECT s FROM LessonSection s JOIN s.lesson l WHERE l.slug = :lessonSlug AND s.sectionOrder = :sectionOrder")
    Optional<LessonSection> findByLessonSlugAndSectionOrder(
            @Param("lessonSlug") String lessonSlug,
            @Param("sectionOrder") Integer sectionOrder
    );
}
