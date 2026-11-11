package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.Difficulty;
import com.company.Bugsnip.entity.Problem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemRepository extends JpaRepository<Problem, Long> {

    Optional<Problem> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Problem> findAllByOrderByProblemNumberAsc();

    @Query("SELECT DISTINCT p FROM Problem p " +
           "LEFT JOIN p.tags t " +
           "WHERE (:difficulty IS NULL OR p.difficulty = :difficulty) " +
           "AND (:tag IS NULL OR LOWER(t) = LOWER(:tag)) " +
           "AND (:search IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY p.problemNumber ASC")
    List<Problem> searchProblems(
            @Param("difficulty") Difficulty difficulty,
            @Param("tag") String tag,
            @Param("search") String search
    );
}

