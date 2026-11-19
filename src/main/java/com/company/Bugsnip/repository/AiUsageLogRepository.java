package com.company.Bugsnip.repository;

import com.company.Bugsnip.entity.AiUsageLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface AiUsageLogRepository extends JpaRepository<AiUsageLog, Long> {

    long countByUserIdAndCreatedAtAfter(Long userId, LocalDateTime since);

    @Query("SELECT COALESCE(SUM(COALESCE(l.promptTokens, 0) + COALESCE(l.outputTokens, 0)), 0) " +
           "FROM AiUsageLog l WHERE l.userId = :userId AND l.createdAt >= :since")
    long sumTotalTokensByUserIdAndCreatedAtAfter(@Param("userId") Long userId, @Param("since") LocalDateTime since);

    long countByCreatedAtAfter(LocalDateTime since);

    @Query("SELECT COALESCE(SUM(COALESCE(l.promptTokens, 0) + COALESCE(l.outputTokens, 0)), 0) " +
           "FROM AiUsageLog l WHERE l.createdAt >= :since")
    long sumGlobalTokensSince(@Param("since") LocalDateTime since);
}
