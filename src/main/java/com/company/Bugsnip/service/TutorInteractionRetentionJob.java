package com.company.Bugsnip.service;

import com.company.Bugsnip.repository.TutorInteractionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class TutorInteractionRetentionJob {

    private final TutorInteractionRepository tutorInteractionRepository;

    @Value("${tutor.interactions.retention-days:90}")
    private int retentionDays;

    /**
     * Daily cleanup job to enforce data minimization by purging
     * interaction records older than the configured retention threshold.
     */
    @Scheduled(cron = "${tutor.interactions.cleanup-cron:0 0 2 * * ?}")
    @Transactional
    public int purgeOldInteractions() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(retentionDays);
        int deleted = tutorInteractionRepository.deleteOlderThan(cutoff);
        log.info("[TutorInteractionRetentionJob] Purged {} tutor interaction records older than {} days (cutoff: {})",
                deleted, retentionDays, cutoff);
        return deleted;
    }
}
