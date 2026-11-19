package com.company.Bugsnip.ai.guard;

import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.exception.AiRateLimitedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;

class AiUsageGuardTest {

    private AiProperties properties;
    private AtomicLong currentTime;
    private AiUsageGuard guard;

    @BeforeEach
    void setUp() {
        properties = new AiProperties();
        properties.getGuard().setPerMinuteLimit(3);
        properties.getGuard().setPerDayLimit(5);
        properties.getGuard().setTokensPerUserPerDayLimit(1000);
        properties.getGuard().setGlobalDailyTokenCap(2000);

        currentTime = new AtomicLong(1_000_000L);
        guard = new AiUsageGuard(properties, currentTime::get);
    }

    @Test
    @DisplayName("Should enforce per-minute request limit and calculate secondsRemaining")
    void enforcesPerMinuteLimit() {
        Long userId = 1L;

        // 3 requests allowed within 1 minute
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));
        currentTime.addAndGet(10_000); // +10s
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));
        currentTime.addAndGet(10_000); // +20s total
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));

        // 4th request within the same minute should be rejected
        currentTime.addAndGet(5_000); // +25s total
        AiRateLimitedException ex = assertThrows(AiRateLimitedException.class, () -> guard.checkRateLimit(userId));
        assertTrue(ex.getMessage().contains("per minute"));
        assertTrue(ex.getSecondsRemaining() > 0);
        assertEquals(35, ex.getSecondsRemaining()); // 60s - 25s = 35s

        // Advance time past the 60s window of the oldest request (+40s, total 65s)
        currentTime.addAndGet(40_000);
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));
    }

    @Test
    @DisplayName("Should enforce per-day request limit")
    void enforcesPerDayLimit() {
        Long userId = 2L;

        // Limit is 5 per day. Advance time by 2 minutes between calls to avoid minute limit
        for (int i = 0; i < 5; i++) {
            currentTime.addAndGet(120_000);
            assertDoesNotThrow(() -> guard.checkRateLimit(userId));
        }

        // 6th call should exceed daily limit
        currentTime.addAndGet(120_000);
        AiRateLimitedException ex = assertThrows(AiRateLimitedException.class, () -> guard.checkRateLimit(userId));
        assertTrue(ex.getMessage().contains("per day"));
        assertTrue(ex.getSecondsRemaining() > 0);
    }

    @Test
    @DisplayName("Should enforce per-user daily token limit")
    void enforcesUserTokenLimit() {
        Long userId = 3L;

        guard.recordTokenUsage(userId, 600);
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));

        guard.recordTokenUsage(userId, 500); // Total: 1100 > 1000 limit
        AiRateLimitedException ex = assertThrows(AiRateLimitedException.class, () -> guard.checkRateLimit(userId));
        assertTrue(ex.getMessage().contains("token budget"));
        assertTrue(ex.getSecondsRemaining() > 0);

        // Advance time past 24 hours
        currentTime.addAndGet(86_400_000L + 1000L);
        assertDoesNotThrow(() -> guard.checkRateLimit(userId));
    }

    @Test
    @DisplayName("Should enforce global daily token cap across all users")
    void enforcesGlobalTokenCap() {
        Long userA = 10L;
        Long userB = 20L;

        // userA uses 900 tokens (within user limit of 1000)
        guard.recordTokenUsage(userA, 900);
        // userB uses 900 tokens (within user limit of 1000)
        guard.recordTokenUsage(userB, 900);

        // Another user uses 300 tokens -> total 2100 > 2000 global cap
        guard.recordTokenUsage(30L, 300);

        AiRateLimitedException ex = assertThrows(AiRateLimitedException.class, () -> guard.checkRateLimit(40L));
        assertTrue(ex.getMessage().contains("Global daily AI token quota"));
        assertTrue(ex.getSecondsRemaining() > 0);
    }

    @Test
    @DisplayName("Should ensure isolation between different users")
    void isolatesUsers() {
        Long user1 = 100L;
        Long user2 = 200L;

        // Exhaust user1's minute limit
        for (int i = 0; i < 3; i++) {
            guard.checkRateLimit(user1);
        }
        assertThrows(AiRateLimitedException.class, () -> guard.checkRateLimit(user1));

        // user2 should not be affected
        assertDoesNotThrow(() -> guard.checkRateLimit(user2));
    }

    @Test
    @DisplayName("Should enforce in-flight execution guard for concurrent user calls")
    void enforcesInFlightGuard() {
        Long userId = 500L;

        // Acquire lock
        assertDoesNotThrow(() -> guard.acquireInFlight(userId));

        // Second acquire attempt should fail fast
        AiRateLimitedException ex = assertThrows(AiRateLimitedException.class, () -> guard.acquireInFlight(userId));
        assertTrue(ex.getMessage().contains("already in progress"));

        // Release lock
        guard.releaseInFlight(userId);

        // Now acquire should succeed again
        assertDoesNotThrow(() -> guard.acquireInFlight(userId));
        guard.releaseInFlight(userId);
    }
}
