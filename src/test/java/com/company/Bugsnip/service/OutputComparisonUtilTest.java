package com.company.Bugsnip.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OutputComparisonUtilTest {

    @Test
    @DisplayName("Should compare matching outputs with identical content")
    void testIdenticalOutputs() {
        assertTrue(OutputComparisonUtil.compareOutputs("0 1", "0 1"));
        assertTrue(OutputComparisonUtil.compareOutputs("true", "true"));
    }

    @Test
    @DisplayName("Should ignore trailing newlines and carriage returns")
    void testTrailingNewlinesAndCarriageReturns() {
        assertTrue(OutputComparisonUtil.compareOutputs("0 1\n", "0 1"));
        assertTrue(OutputComparisonUtil.compareOutputs("0 1\r\n", "0 1\n\n"));
        assertTrue(OutputComparisonUtil.compareOutputs("olleh\n\n\n", "olleh"));
    }

    @Test
    @DisplayName("Should trim trailing whitespace per line")
    void testTrailingWhitespacePerLine() {
        assertTrue(OutputComparisonUtil.compareOutputs("0 1   \n", "0 1"));
        assertTrue(OutputComparisonUtil.compareOutputs("line 1   \nline 2 \t ", "line 1\nline 2"));
    }

    @Test
    @DisplayName("Should detect actual differences in output")
    void testDifferentOutputs() {
        assertFalse(OutputComparisonUtil.compareOutputs("0 1", "1 0"));
        assertFalse(OutputComparisonUtil.compareOutputs("true", "false"));
        assertFalse(OutputComparisonUtil.compareOutputs("hello", "olleh"));
        assertFalse(OutputComparisonUtil.compareOutputs("6", "7"));
    }

    @Test
    @DisplayName("Should handle null and empty values gracefully")
    void testNullAndEmpty() {
        assertTrue(OutputComparisonUtil.compareOutputs("", ""));
        assertTrue(OutputComparisonUtil.compareOutputs(null, null));
        assertTrue(OutputComparisonUtil.compareOutputs("   \n\n", ""));
        assertFalse(OutputComparisonUtil.compareOutputs(null, "content"));
        assertFalse(OutputComparisonUtil.compareOutputs("content", null));
    }
}

