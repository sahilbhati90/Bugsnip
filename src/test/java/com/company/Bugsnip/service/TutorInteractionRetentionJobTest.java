package com.company.Bugsnip.service;

import com.company.Bugsnip.repository.TutorInteractionRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TutorInteractionRetentionJobTest {

    @Mock
    private TutorInteractionRepository tutorInteractionRepository;

    @InjectMocks
    private TutorInteractionRetentionJob retentionJob;

    @Test
    @DisplayName("Purge job deletes interactions older than configured retention days")
    void purgeDeletesInteractionsOlderThanRetentionDays() {
        ReflectionTestUtils.setField(retentionJob, "retentionDays", 90);
        when(tutorInteractionRepository.deleteOlderThan(org.mockito.ArgumentMatchers.any(LocalDateTime.class)))
                .thenReturn(5);

        LocalDateTime beforeRun = LocalDateTime.now().minusDays(90);
        retentionJob.purgeOldInteractions();

        ArgumentCaptor<LocalDateTime> captor = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(tutorInteractionRepository).deleteOlderThan(captor.capture());

        LocalDateTime cutoff = captor.getValue();
        // Cutoff should be approximately 90 days ago (within 5 seconds)
        assertTrue(cutoff.isAfter(beforeRun.minusSeconds(5)));
        assertTrue(cutoff.isBefore(LocalDateTime.now().minusDays(89)));
    }
}
