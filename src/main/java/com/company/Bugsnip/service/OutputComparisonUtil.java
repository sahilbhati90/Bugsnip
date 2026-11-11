package com.company.Bugsnip.service;

import java.util.regex.Pattern;

public final class OutputComparisonUtil {

    private static final Pattern TRAILING_SPACES_PER_LINE = Pattern.compile("[ \\t]+$", Pattern.MULTILINE);
    private static final Pattern TRAILING_NEWLINES = Pattern.compile("[\\r\\n]+$");

    private OutputComparisonUtil() {
    }

    /**
     * Normalizes output by converting Windows/Mac line endings to \n,
     * stripping trailing whitespace on each line, and stripping all trailing newlines.
     */
    public static String normalize(String s) {
        if (s == null) {
            return "";
        }
        String normalized = s.replace("\r\n", "\n").replace('\r', '\n');
        normalized = TRAILING_SPACES_PER_LINE.matcher(normalized).replaceAll("");
        normalized = TRAILING_NEWLINES.matcher(normalized).replaceAll("");
        return normalized;
    }

    /**
     * Compares the actual program stdout against the expected output.
     */
    public static boolean compareOutputs(String actual, String expected) {
        return normalize(actual).equals(normalize(expected));
    }
}

