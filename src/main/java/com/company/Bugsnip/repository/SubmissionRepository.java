package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByUserIdAndProblemSlugOrderByCreatedAtDesc(Long userId, String slug);

    List<Submission> findByUserIdAndProblemIdOrderByCreatedAtDesc(Long userId, Long problemId);

    List<Submission> findByUserIdOrderByCreatedAtDesc(Long userId);

    void deleteByUserId(Long userId);
}

