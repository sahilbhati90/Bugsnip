package com.company.Bugsnip.ai.resilience;

import lombok.extern.slf4j.Slf4j;

import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.LongSupplier;

/**
 * Lightweight, thread-safe in-house circuit breaker.
 * Transitions:
 * - CLOSED -> OPEN after N consecutive failures.
 * - OPEN -> HALF_OPEN after cooldown duration passes (permits 1 trial call).
 * - HALF_OPEN -> CLOSED on success.
 * - HALF_OPEN -> OPEN on failure (resets cooldown).
 */
@Slf4j
public class SimpleCircuitBreaker {

    public enum State {
        CLOSED,
        OPEN,
        HALF_OPEN
    }

    private final int failureThreshold;
    private final long cooldownDurationMs;
    private final LongSupplier timeProvider;

    private final AtomicReference<State> state = new AtomicReference<>(State.CLOSED);
    private final AtomicInteger consecutiveFailures = new AtomicInteger(0);
    private volatile long lastFailureTimeMs = 0L;

    public SimpleCircuitBreaker(int failureThreshold, long cooldownDurationMs) {
        this(failureThreshold, cooldownDurationMs, System::currentTimeMillis);
    }

    public SimpleCircuitBreaker(int failureThreshold, long cooldownDurationMs, LongSupplier timeProvider) {
        this.failureThreshold = Math.max(1, failureThreshold);
        this.cooldownDurationMs = Math.max(0, cooldownDurationMs);
        this.timeProvider = timeProvider != null ? timeProvider : System::currentTimeMillis;
    }

    public synchronized boolean allowRequest() {
        State current = state.get();
        if (current == State.CLOSED) {
            return true;
        }

        long now = timeProvider.getAsLong();
        if (current == State.OPEN) {
            if (now - lastFailureTimeMs >= cooldownDurationMs) {
                log.info("[CircuitBreaker] Cooldown elapsed ({} ms). Transitioning to HALF_OPEN for trial call.",
                        cooldownDurationMs);
                state.set(State.HALF_OPEN);
                return true;
            }
            return false;
        }

        // Current is HALF_OPEN: trial call in progress
        return true;
    }

    public synchronized void recordSuccess() {
        State previous = state.getAndSet(State.CLOSED);
        consecutiveFailures.set(0);
        if (previous != State.CLOSED) {
            log.info("[CircuitBreaker] Success recorded. Transitioned from {} to CLOSED.", previous);
        }
    }

    public synchronized void recordFailure() {
        long now = timeProvider.getAsLong();
        lastFailureTimeMs = now;
        State current = state.get();

        if (current == State.HALF_OPEN) {
            state.set(State.OPEN);
            log.warn("[CircuitBreaker] Trial call failed in HALF_OPEN. Transitioning back to OPEN for cooldown.");
            return;
        }

        int failures = consecutiveFailures.incrementAndGet();
        if (failures >= failureThreshold) {
            state.set(State.OPEN);
            log.warn("[CircuitBreaker] {} consecutive failures reached threshold {}. Transitioning to OPEN for {} ms cooldown.",
                    failures, failureThreshold, cooldownDurationMs);
        }
    }

    public State getState() {
        return state.get();
    }

    public int getConsecutiveFailures() {
        return consecutiveFailures.get();
    }

    public synchronized void reset() {
        state.set(State.CLOSED);
        consecutiveFailures.set(0);
        lastFailureTimeMs = 0L;
    }
}
