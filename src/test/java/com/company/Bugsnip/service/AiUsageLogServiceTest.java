package com.company.Bugsnip.service;

import com.company.Bugsnip.ai.dto.AiLogStatus;
import com.company.Bugsnip.ai.dto.AiPurpose;
import com.company.Bugsnip.entity.AiUsageLog;
import com.company.Bugsnip.repository.AiUsageLogRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AiUsageLogServiceTest {

    @Mock
    private AiUsageLogRepository repository;

    @InjectMocks
    private AiUsageLogService service;

    @Test
    @DisplayName("Should record OK usage log entry with metadata only")
    void recordsOkLog() {
        when(repository.save(any(AiUsageLog.class))).thenAnswer(inv -> inv.getArgument(0));

        AiUsageLog recorded = service.recordUsage(
                123L,
                AiPurpose.CHECKPOINT_ASSESS,
                "java/intro",
                "node-1",
                "gemini-3.5-flash-lite",
                150,
                45,
                420L,
                AiLogStatus.OK,
                null
        );

        assertNotNull(recorded);
        assertEquals(123L, recorded.getUserId());
        assertEquals(AiPurpose.CHECKPOINT_ASSESS, recorded.getPurpose());
        assertEquals("java/intro", recorded.getLessonSlug());
        assertEquals("node-1", recorded.getNodeId());
        assertEquals("gemini-3.5-flash-lite", recorded.getModel());
        assertEquals(150, recorded.getPromptTokens());
        assertEquals(45, recorded.getOutputTokens());
        assertEquals(420L, recorded.getLatencyMs());
        assertEquals(AiLogStatus.OK, recorded.getStatus());
        assertNull(recorded.getErrorCode());
        assertNotNull(recorded.getCreatedAt());

        verify(repository, times(1)).save(any(AiUsageLog.class));
    }

    @Test
    @DisplayName("Should record failed usage log entry with error status and error code")
    void recordsFailedLog() {
        when(repository.save(any(AiUsageLog.class))).thenAnswer(inv -> inv.getArgument(0));

        AiUsageLog recorded = service.recordUsage(
                123L,
                AiPurpose.DOUBT_ANSWER,
                "java/intro",
                "doubt-gate",
                "gemini-3.5-flash-lite",
                0,
                0,
                3000L,
                AiLogStatus.TIMEOUT,
                "CONNECT_TIMEOUT"
        );

        assertNotNull(recorded);
        assertEquals(AiLogStatus.TIMEOUT, recorded.getStatus());
        assertEquals("CONNECT_TIMEOUT", recorded.getErrorCode());
        assertEquals(0, recorded.getPromptTokens());
        assertEquals(0, recorded.getOutputTokens());
    }

    @Test
    @DisplayName("Verified that AiUsageLog entity contains NO fields for prompts, learner text, or model output")
    void entityContainsNoTextPayloadFields() {
        Field[] fields = AiUsageLog.class.getDeclaredFields();
        for (Field field : fields) {
            String name = field.getName().toLowerCase();
            assertFalse(name.contains("prompt_text"), "Entity must not store prompt text: " + name);
            assertFalse(name.contains("prompttext"), "Entity must not store prompt text: " + name);
            assertFalse(name.contains("learner"), "Entity must not store learner text: " + name);
            assertFalse(name.contains("answer"), "Entity must not store learner answer: " + name);
            assertFalse(name.contains("output_text"), "Entity must not store output text: " + name);
            assertFalse(name.contains("outputtext"), "Entity must not store output text: " + name);
            assertFalse(name.contains("response_text"), "Entity must not store response text: " + name);
            assertFalse(name.contains("body"), "Entity must not store raw body: " + name);
            assertFalse(name.contains("content"), "Entity must not store content: " + name);
        }
    }

    @Test
    @DisplayName("Should query daily totals per user and globally")
    void queriesDailyTotals() {
        LocalDateTime since = LocalDateTime.now().minusDays(1);
        when(repository.sumTotalTokensByUserIdAndCreatedAtAfter(10L, since)).thenReturn(1200L);
        when(repository.countByUserIdAndCreatedAtAfter(10L, since)).thenReturn(5L);
        when(repository.sumGlobalTokensSince(since)).thenReturn(45000L);
        when(repository.countByCreatedAtAfter(since)).thenReturn(210L);

        assertEquals(1200L, service.getDailyTotalTokensForUser(10L, since));
        assertEquals(5L, service.getDailyRequestCountForUser(10L, since));
        assertEquals(45000L, service.getGlobalDailyTotalTokens(since));
        assertEquals(210L, service.getGlobalDailyRequestCount(since));
    }
}
