package com.company.Bugsnip.ai.checkpoint;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class CheckpointAnswerPreCheckTest {

    private CheckpointAnswerPreCheck preCheck;

    @BeforeEach
    void setUp() {
        preCheck = new CheckpointAnswerPreCheck();
    }

    @Test
    @DisplayName("Null or empty string triggers NUDGE")
    void nullOrEmptyTriggersNudge() {
        PreCheckResult nullRes = preCheck.check(null, null, "Add the two numbers together");
        assertFalse(nullRes.isPassed());
        assertNotNull(nullRes.getNudgeMessage());
        assertTrue(nullRes.getNudgeMessage().contains("Add the two numbers together"));

        PreCheckResult emptyRes = preCheck.check("   ", null, "Add the two numbers together");
        assertFalse(emptyRes.isPassed());
        assertNotNull(emptyRes.getNudgeMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {"ok", "OK.", "k", "idk", "asdf", "dunno", "skip", "help", "nope", "not sure"})
    @DisplayName("Known low-effort phrases trigger NUDGE")
    void lowEffortPhrasesTriggerNudge(String phrase) {
        PreCheckResult res = preCheck.check(phrase, null, "Store both values in variables");
        assertFalse(res.isPassed(), "Expected phrase '" + phrase + "' to fail pre-check");
        assertNotNull(res.getNudgeMessage());
        assertTrue(res.getNudgeMessage().contains("Store both values in variables"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"aaaaaaa", "zzzzzzzzzz", "sdfsdfsdf", "abcabcabc"})
    @DisplayName("Repeated single char or low unique character ratio triggers NUDGE")
    void repeatedCharsTriggerNudge(String text) {
        PreCheckResult res = preCheck.check(text, null, "Think about variables");
        assertFalse(res.isPassed(), "Expected text '" + text + "' to fail pre-check");
        assertNotNull(res.getNudgeMessage());
    }

    @ParameterizedTest
    @ValueSource(strings = {"👍👍👍", "12345", "!@#$%^&*()"})
    @DisplayName("Inputs without letters trigger NUDGE")
    void nonLetterInputsTriggerNudge(String text) {
        PreCheckResult res = preCheck.check(text, null, "Use words to explain");
        assertFalse(res.isPassed());
        assertNotNull(res.getNudgeMessage());
    }

    @Test
    @DisplayName("Submitting identical previous answer triggers duplicate NUDGE")
    void identicalPreviousAnswerTriggersNudge() {
        String prev = "We will calculate total price";
        String curr = "we will   calculate TOTAL price. ";
        PreCheckResult res = preCheck.check(curr, prev, "Consider variables");
        assertFalse(res.isPassed());
        assertTrue(res.getNudgeMessage().contains("exact same answer"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Store both prices in memory, add them together, and display the final total",
            "We declare two variables for the prices and sum them with +",
            "Read the prices into two separate variables, compute total = a + b, then print total"
    })
    @DisplayName("Substantive learner answers pass pre-check")
    void substantiveAnswersPass(String answer) {
        PreCheckResult res = preCheck.check(answer, null, "Use variables");
        assertTrue(res.isPassed(), "Expected answer to pass: " + answer);
        assertNull(res.getNudgeMessage());
    }
}
