package com.company.Bugsnip.service;

import com.company.Bugsnip.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe sliding-window rate limiter and in-flight execution coordinator per user.
 * Default policy:
 * - Run: 10 requests per 60 seconds per user.
 * - Submit: 5 requests per 60 seconds per user.
 * - In-flight: at most 1 active submission per user per problem.
 *
 * TODO: Replace with Redis distributed rate limiting and Redisson distributed locks
 * in multi-node production deployment.
 */
@Service
public class RateLimiterService {

    private static final int MAX_RUN_REQUESTS = 10;
    private static final int MAX_SUBMIT_REQUESTS = 5;
    private static final int MAX_PROFILE_UPDATE_REQUESTS = 20;
    private static final long WINDOW_MS = 60_000L; // 1 minute

    private final Map<Long, Deque<Long>> userRunTimestamps = new ConcurrentHashMap<>();
    private final Map<Long, Deque<Long>> userSubmitTimestamps = new ConcurrentHashMap<>();
    private final Map<Long, Deque<Long>> userProfileUpdateTimestamps = new ConcurrentHashMap<>();
    private final Map<Long, Deque<Long>> userSettingsUpdateTimestamps = new ConcurrentHashMap<>();
    private final Set<String> inFlightSubmissions = ConcurrentHashMap.newKeySet();

    public void checkRateLimit(Long userId) {
        if (userId == null) {
            return;
        }

        long now = Instant.now().toEpochMilli();

        userRunTimestamps.compute(userId, (id, timestamps) -> {
            if (timestamps == null) {
                timestamps = new ArrayDeque<>();
            }

            while (!timestamps.isEmpty() && (now - timestamps.peekFirst() > WINDOW_MS)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= MAX_RUN_REQUESTS) {
                long oldest = timestamps.peekFirst();
                long waitMs = WINDOW_MS - (now - oldest);
                int waitSeconds = (int) Math.ceil(Math.max(1, waitMs) / 1000.0);
                throw new RateLimitExceededException(
                        "Rate limit exceeded. You can run code at most " + MAX_RUN_REQUESTS + " times per minute. Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }

            timestamps.addLast(now);
            return timestamps;
        });
    }

    public void checkSubmitRateLimit(Long userId) {
        if (userId == null) {
            return;
        }

        long now = Instant.now().toEpochMilli();

        userSubmitTimestamps.compute(userId, (id, timestamps) -> {
            if (timestamps == null) {
                timestamps = new ArrayDeque<>();
            }

            while (!timestamps.isEmpty() && (now - timestamps.peekFirst() > WINDOW_MS)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= MAX_SUBMIT_REQUESTS) {
                long oldest = timestamps.peekFirst();
                long waitMs = WINDOW_MS - (now - oldest);
                int waitSeconds = (int) Math.ceil(Math.max(1, waitMs) / 1000.0);
                throw new RateLimitExceededException(
                        "Submit rate limit exceeded. You can submit at most " + MAX_SUBMIT_REQUESTS + " times per minute. Please wait " + waitSeconds + " seconds.",
                        waitSeconds
                );
            }

            timestamps.addLast(now);
            return timestamps;
        });
    }

    public void acquireInFlight(Long userId, String problemSlug) {
        if (userId == null || problemSlug == null) {
            return;
        }
        String key = userId + ":" + problemSlug.toLowerCase();
        if (!inFlightSubmissions.add(key)) {
            throw new IllegalStateException("A submission is already in progress for this problem. Please wait for it to complete.");
        }
    }

    public void releaseInFlight(Long userId, String problemSlug) {
        if (userId == null || problemSlug == null) {
            return;
        }
        String key = userId + ":" + problemSlug.toLowerCase();
        inFlightSubmissions.remove(key);
    }

    public void checkProfileUpdateRateLimit(Long userId) {
        if (userId == null) {
            return;
        }

        long now = Instant.now().toEpochMilli();

        userProfileUpdateTimestamps.compute(userId, (id, timestamps) -> {
            if (timestamps == null) {
                timestamps = new ArrayDeque<>();
            }

            while (!timestamps.isEmpty() && (now - timestamps.peekFirst() > WINDOW_MS)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= MAX_PROFILE_UPDATE_REQUESTS) {
                long oldest = timestamps.peekFirst();
                long waitMs = WINDOW_MS - (now - oldest);
                int waitSeconds = (int) Math.ceil(Math.max(1, waitMs) / 1000.0);
                throw new RateLimitExceededException(
                        "Too many profile updates. Please wait " + waitSeconds + " seconds before trying again.",
                        waitSeconds
                );
            }

            timestamps.addLast(now);
            return timestamps;
        });
    }

    public void checkSettingsUpdateRateLimit(Long userId) {
        if (userId == null) {
            return;
        }

        long now = Instant.now().toEpochMilli();

        userSettingsUpdateTimestamps.compute(userId, (id, timestamps) -> {
            if (timestamps == null) {
                timestamps = new ArrayDeque<>();
            }

            while (!timestamps.isEmpty() && (now - timestamps.peekFirst() > WINDOW_MS)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= MAX_PROFILE_UPDATE_REQUESTS) {
                long oldest = timestamps.peekFirst();
                long waitMs = WINDOW_MS - (now - oldest);
                int waitSeconds = (int) Math.ceil(Math.max(1, waitMs) / 1000.0);
                throw new RateLimitExceededException(
                        "Too many settings updates. Please wait " + waitSeconds + " seconds before trying again.",
                        waitSeconds
                );
            }

            timestamps.addLast(now);
            return timestamps;
        });
    }

    public void resetForUser(Long userId) {
        if (userId != null) {
            userRunTimestamps.remove(userId);
            userSubmitTimestamps.remove(userId);
            userProfileUpdateTimestamps.remove(userId);
            userSettingsUpdateTimestamps.remove(userId);
            inFlightSubmissions.removeIf(key -> key.startsWith(userId + ":"));
        }
    }
}
