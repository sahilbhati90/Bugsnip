package com.company.Bugsnip.service;

import com.company.Bugsnip.ai.dto.AiLogStatus;
import com.company.Bugsnip.ai.dto.AiPurpose;
import com.company.Bugsnip.entity.AiUsageLog;
import com.company.Bugsnip.repository.AiUsageLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Service to record and query AI usage metrics.
 * CRITICAL PRIVACY RULE: Records METADATA ONLY (tokens, latency, status, IDs).
 * NEVER prompts, learner text, model outputs, or credentials.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiUsageLogService {

    private final AiUsageLogRepository repository;

    @Transactional
    public AiUsageLog recordLog(AiUsageLog entry) {
        if (entry == null) {
            return null;
        }
        if (entry.getCreatedAt() == null) {
            entry.setCreatedAt(LocalDateTime.now());
        }
        AiUsageLog saved = repository.save(entry);
        log.debug("[AiUsageLog] Recorded id={} userId={} purpose={} status={} latency={}ms tokens={}+{}",
                saved.getId(), saved.getUserId(), saved.getPurpose(), saved.getStatus(),
                saved.getLatencyMs(), saved.getPromptTokens(), saved.getOutputTokens());
        return saved;
    }

    @Transactional
    public AiUsageLog recordUsage(Long userId,
                                  AiPurpose purpose,
                                  String lessonSlug,
                                  String nodeId,
                                  String model,
                                  Integer promptTokens,
                                  Integer outputTokens,
                                  Long latencyMs,
                                  AiLogStatus status,
                                  String errorCode) {
        AiUsageLog entry = AiUsageLog.builder()
                .userId(userId)
                .purpose(purpose != null ? purpose : AiPurpose.PING)
                .lessonSlug(lessonSlug)
                .nodeId(nodeId)
                .model(model)
                .promptTokens(promptTokens != null ? promptTokens : 0)
                .outputTokens(outputTokens != null ? outputTokens : 0)
                .latencyMs(latencyMs)
                .status(status != null ? status : AiLogStatus.OK)
                .errorCode(errorCode)
                .createdAt(LocalDateTime.now())
                .build();
        return recordLog(entry);
    }

    @Transactional(readOnly = true)
    public long getDailyTotalTokensForUser(Long userId, LocalDateTime since) {
        if (userId == null) {
            return 0L;
        }
        return repository.sumTotalTokensByUserIdAndCreatedAtAfter(userId, since);
    }

    @Transactional(readOnly = true)
    public long getDailyRequestCountForUser(Long userId, LocalDateTime since) {
        if (userId == null) {
            return 0L;
        }
        return repository.countByUserIdAndCreatedAtAfter(userId, since);
    }

    @Transactional(readOnly = true)
    public long getGlobalDailyTotalTokens(LocalDateTime since) {
        return repository.sumGlobalTokensSince(since);
    }

    @Transactional(readOnly = true)
    public long getGlobalDailyRequestCount(LocalDateTime since) {
        return repository.countByCreatedAtAfter(since);
    }
}
