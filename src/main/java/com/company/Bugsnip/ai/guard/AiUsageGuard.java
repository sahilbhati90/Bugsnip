package com.company.Bugsnip.ai.guard;

import com.company.Bugsnip.config.AiProperties;
import com.company.Bugsnip.exception.AiRateLimitedException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

/**
 * Thread-safe, in-memory usage guard and rate limiter for AI interactions.
 * Modeled after {@link com.company.Bugsnip.service.RateLimiterService}.
 *
 * Enforces:
 * 1. Per-user per-minute request limit (default 10 requests / 60 seconds).
 * 2. Per-user per-day request limit (default 100 requests / 24 hours).
 * 3. Per-user per-day token budget (default 50,000 tokens / 24 hours).
 * 4. Global daily token cap (default 500,000 tokens / 24 hours).
 * 5. In-flight lock (at most 1 concurrent AI request per user).
 *
 * ARCHITECTURAL LIMITATION & PRODUCTION UPGRADE PATH:
 * Limits are tracked in-memory per JVM instance and will reset upon application restart.
 * In a multi-instance production deployment, this must be migrated to Redis
 * (e.g., Redis sliding-window sorted sets and Redisson distributed locks).
 */
@Slf4j
@Component
public class AiUsageGuard {

    private static final long MINUTE_WINDOW_MS = 60_000L;
    private static final long DAY_WINDOW_MS = 86_400_000L; // 24 hours

    private final AiProperties aiProperties;
    private final LongSupplier timeProvider;

    private final Map<Long, Deque<Long>> userMinuteTimestamps = new ConcurrentHashMap<>();
    private final Map<Long, Deque<Long>> userDayTimestamps = new ConcurrentHashMap<>();
    private final Map<Long, Deque<TokenEntry>> userDayTokens = new ConcurrentHashMap<>();
    private final Deque<TokenEntry> globalDayTokens = new ArrayDeque<>();
    private final Set<Long> inFlightUsers = ConcurrentHashMap.newKeySet();

    public record TokenEntry(long timestamp, int tokens) {}

    @org.springframework.beans.factory.annotation.Autowired
    public AiUsageGuard(AiProperties aiProperties) {
        this(aiProperties, System::currentTimeMillis);
    }

    public AiUsageGuard(AiProperties aiProperties, LongSupplier timeProvider) {
        this.aiProperties = aiProperties != null ? aiProperties : new AiProperties();
        this.timeProvider = timeProvider != null ? timeProvider : System::currentTimeMillis;
    }

    /**
     * Checks if the user is allowed to initiate an AI request based on per-minute,
     * per-day, user token budget, and global token cap.
     * Records the request timestamps if allowed.
     */
    public void checkRateLimit(Long userId) {
        long now = timeProvider.getAsLong();
        AiProperties.UsageGuardProperties config = aiProperties.getGuard();

        // 1. Global token cap check
        checkGlobalTokenCap(now, config.getGlobalDailyTokenCap());

        if (userId == null) {
            return;
        }

        // 2. User daily token cap check
        checkUserDailyTokenCap(userId, now, config.getTokensPerUserPerDayLimit());

        // 3. User per-minute request limit check
        checkUserMinuteLimit(userId, now, config.getPerMinuteLimit());

        // 4. User per-day request limit check
        checkUserDayLimit(userId, now, config.getPerDayLimit());
    }

    /**
     * Acquires an in-flight execution lock for the given user (max 1 concurrent call).
     */
    public void acquireInFlight(Long userId) {
        if (userId == null) {
            return;
        }
        if (!inFlightUsers.add(userId)) {
            throw new AiRateLimitedException(
                    "An AI request is already in progress for this user. Please wait for it to complete.",
                    1
            );
        }
    }

    /**
     * Releases the in-flight execution lock for the given user.
     */
    public void releaseInFlight(Long userId) {
        if (userId == null) {
            return;
        }
        inFlightUsers.remove(userId);
    }

    /**
     * Records token usage upon successful completion of an AI call.
     */
    public void recordTokenUsage(Long userId, int tokensUsed) {
        if (tokensUsed <= 0) {
            return;
        }
        long now = timeProvider.getAsLong();

        // Record user token usage
        if (userId != null) {
            userDayTokens.compute(userId, (id, deque) -> {
                if (deque == null) {
                    deque = new ArrayDeque<>();
                }
                pruneTokens(deque, now);
                deque.addLast(new TokenEntry(now, tokensUsed));
                return deque;
            });
        }

        // Record global token usage
        synchronized (globalDayTokens) {
            pruneTokens(globalDayTokens, now);
            globalDayTokens.addLast(new TokenEntry(now, tokensUsed));
        }
    }

    private void checkGlobalTokenCap(long now, int globalCap) {
        if (globalCap <= 0) {
            return;
        }
        synchronized (globalDayTokens) {
            pruneTokens(globalDayTokens, now);
            int total = sumTokens(globalDayTokens);
            if (total >= globalCap) {
                long oldest = globalDayTokens.isEmpty() ? now : globalDayTokens.peekFirst().timestamp();
                int waitSeconds = calculateWaitSeconds(now, oldest, DAY_WINDOW_MS);
                throw new AiRateLimitedException(
                        "Global daily AI token quota reached. Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }
        }
    }

    private void checkUserDailyTokenCap(Long userId, long now, int userTokenCap) {
        if (userTokenCap <= 0) {
            return;
        }
        userDayTokens.compute(userId, (id, deque) -> {
            if (deque == null) {
                return null;
            }
            pruneTokens(deque, now);
            int total = sumTokens(deque);
            if (total >= userTokenCap) {
                long oldest = deque.isEmpty() ? now : deque.peekFirst().timestamp();
                int waitSeconds = calculateWaitSeconds(now, oldest, DAY_WINDOW_MS);
                throw new AiRateLimitedException(
                        "Daily AI token budget exceeded (" + total + "/" + userTokenCap + "). Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }
            return deque;
        });
    }

    private void checkUserMinuteLimit(Long userId, long now, int perMinuteLimit) {
        userMinuteTimestamps.compute(userId, (id, deque) -> {
            if (deque == null) {
                deque = new ArrayDeque<>();
            }
            while (!deque.isEmpty() && (now - deque.peekFirst() > MINUTE_WINDOW_MS)) {
                deque.pollFirst();
            }

            if (deque.size() >= perMinuteLimit) {
                long oldest = deque.peekFirst();
                int waitSeconds = calculateWaitSeconds(now, oldest, MINUTE_WINDOW_MS);
                throw new AiRateLimitedException(
                        "AI request limit exceeded. You can make at most " + perMinuteLimit + " requests per minute. Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }

            deque.addLast(now);
            return deque;
        });
    }

    private void checkUserDayLimit(Long userId, long now, int perDayLimit) {
        userDayTimestamps.compute(userId, (id, deque) -> {
            if (deque == null) {
                deque = new ArrayDeque<>();
            }
            while (!deque.isEmpty() && (now - deque.peekFirst() > DAY_WINDOW_MS)) {
                deque.pollFirst();
            }

            if (deque.size() >= perDayLimit) {
                long oldest = deque.peekFirst();
                int waitSeconds = calculateWaitSeconds(now, oldest, DAY_WINDOW_MS);
                throw new AiRateLimitedException(
                        "Daily AI request limit exceeded. You can make at most " + perDayLimit + " requests per day. Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }

            deque.addLast(now);
            return deque;
        });
    }

    private void pruneTokens(Deque<TokenEntry> deque, long now) {
        while (!deque.isEmpty() && (now - deque.peekFirst().timestamp() > DAY_WINDOW_MS)) {
            deque.pollFirst();
        }
    }

    private int sumTokens(Deque<TokenEntry> deque) {
        int sum = 0;
        for (TokenEntry entry : deque) {
            sum += entry.tokens();
        }
        return sum;
    }

    private int calculateWaitSeconds(long now, long oldest, long windowMs) {
        long waitMs = windowMs - (now - oldest);
        return (int) Math.ceil(Math.max(1, waitMs) / 1000.0);
    }

    public void resetAll() {
        userMinuteTimestamps.clear();
        userDayTimestamps.clear();
        userDayTokens.clear();
        synchronized (globalDayTokens) {
            globalDayTokens.clear();
        }
        inFlightUsers.clear();
    }
}
