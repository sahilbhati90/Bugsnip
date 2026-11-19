package com.company.Bugsnip.ai.resilience;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;

class SimpleCircuitBreakerTest {

    @Test
    @DisplayName("Should start in CLOSED state and allow requests")
    void startsClosed() {
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(5, 60_000);
        assertEquals(SimpleCircuitBreaker.State.CLOSED, breaker.getState());
        assertTrue(breaker.allowRequest());
    }

    @Test
    @DisplayName("Failures below threshold should keep circuit CLOSED")
    void failuresBelowThresholdKeepClosed() {
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(3, 60_000);
        breaker.recordFailure();
        breaker.recordFailure();

        assertEquals(SimpleCircuitBreaker.State.CLOSED, breaker.getState());
        assertEquals(2, breaker.getConsecutiveFailures());
        assertTrue(breaker.allowRequest());
    }

    @Test
    @DisplayName("Reaching failure threshold should transition to OPEN and reject requests")
    void reachingThresholdOpensCircuit() {
        AtomicLong mockTime = new AtomicLong(1000L);
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(3, 60_000, mockTime::get);

        breaker.recordFailure();
        breaker.recordFailure();
        breaker.recordFailure();

        assertEquals(SimpleCircuitBreaker.State.OPEN, breaker.getState());
        assertFalse(breaker.allowRequest(), "Should fail fast when OPEN");
    }

    @Test
    @DisplayName("Should transition from OPEN to HALF_OPEN after cooldown passes")
    void cooldownTransitionsToHalfOpen() {
        AtomicLong mockTime = new AtomicLong(1000L);
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(2, 60_000, mockTime::get);

        breaker.recordFailure();
        breaker.recordFailure();
        assertEquals(SimpleCircuitBreaker.State.OPEN, breaker.getState());

        // Advance time by 30s (still within cooldown)
        mockTime.addAndGet(30_000);
        assertFalse(breaker.allowRequest());
        assertEquals(SimpleCircuitBreaker.State.OPEN, breaker.getState());

        // Advance time past cooldown (total 61s)
        mockTime.addAndGet(31_000);
        assertTrue(breaker.allowRequest());
        assertEquals(SimpleCircuitBreaker.State.HALF_OPEN, breaker.getState());
    }

    @Test
    @DisplayName("Successful trial call in HALF_OPEN should close circuit and reset failure count")
    void trialSuccessClosesCircuit() {
        AtomicLong mockTime = new AtomicLong(1000L);
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(2, 60_000, mockTime::get);

        breaker.recordFailure();
        breaker.recordFailure();
        mockTime.addAndGet(65_000);

        assertTrue(breaker.allowRequest());
        assertEquals(SimpleCircuitBreaker.State.HALF_OPEN, breaker.getState());

        breaker.recordSuccess();
        assertEquals(SimpleCircuitBreaker.State.CLOSED, breaker.getState());
        assertEquals(0, breaker.getConsecutiveFailures());
        assertTrue(breaker.allowRequest());
    }

    @Test
    @DisplayName("Failed trial call in HALF_OPEN should re-open circuit for another cooldown")
    void trialFailureReopensCircuit() {
        AtomicLong mockTime = new AtomicLong(1000L);
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(2, 60_000, mockTime::get);

        breaker.recordFailure();
        breaker.recordFailure();
        mockTime.addAndGet(65_000);

        assertTrue(breaker.allowRequest());
        assertEquals(SimpleCircuitBreaker.State.HALF_OPEN, breaker.getState());

        // Trial fails
        breaker.recordFailure();
        assertEquals(SimpleCircuitBreaker.State.OPEN, breaker.getState());
        assertFalse(breaker.allowRequest());

        // Advance 30s (still within new cooldown)
        mockTime.addAndGet(30_000);
        assertFalse(breaker.allowRequest());

        // Advance past new cooldown
        mockTime.addAndGet(31_000);
        assertTrue(breaker.allowRequest());
        assertEquals(SimpleCircuitBreaker.State.HALF_OPEN, breaker.getState());
    }

    @Test
    @DisplayName("Success in CLOSED state should reset consecutive failure count")
    void successInClosedResetsFailures() {
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(3, 60_000);
        breaker.recordFailure();
        breaker.recordFailure();
        assertEquals(2, breaker.getConsecutiveFailures());

        breaker.recordSuccess();
        assertEquals(0, breaker.getConsecutiveFailures());
        assertEquals(SimpleCircuitBreaker.State.CLOSED, breaker.getState());
    }

    @Test
    @DisplayName("Reset should restore breaker to fresh CLOSED state")
    void resetRestoresState() {
        SimpleCircuitBreaker breaker = new SimpleCircuitBreaker(2, 60_000);
        breaker.recordFailure();
        breaker.recordFailure();
        assertEquals(SimpleCircuitBreaker.State.OPEN, breaker.getState());

        breaker.reset();
        assertEquals(SimpleCircuitBreaker.State.CLOSED, breaker.getState());
        assertEquals(0, breaker.getConsecutiveFailures());
        assertTrue(breaker.allowRequest());
    }
}
