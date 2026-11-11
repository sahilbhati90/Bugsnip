package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.TestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TestCaseRepository extends JpaRepository<TestCase, Long> {

    List<TestCase> findByProblemIdOrderByOrderIndexAsc(Long problemId);

    List<TestCase> findByProblemSlugOrderByOrderIndexAsc(String slug);

    List<TestCase> findByProblemIdAndIsSampleTrueOrderByOrderIndexAsc(Long problemId);

    List<TestCase> findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc(String slug);
}

