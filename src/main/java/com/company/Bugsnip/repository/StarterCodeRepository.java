package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.StarterCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StarterCodeRepository extends JpaRepository<StarterCode, Long> {

    List<StarterCode> findByProblemId(Long problemId);

    Optional<StarterCode> findByProblemIdAndLanguageIgnoreCase(Long problemId, String language);

    Optional<StarterCode> findByProblemSlugAndLanguageIgnoreCase(String slug, String language);
}

