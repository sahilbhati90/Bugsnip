package com.company.Bugsnip.ai.checkpoint;

import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * Pure heuristic validator for open-answer checkpoint responses.
 * Detects low-effort submissions, filler responses, repeated inputs,
 * and produces helpful, context-specific nudge guidance without LLM invocation.
 */
@Component
public class CheckpointAnswerPreCheck {

    public static final int MIN_WORD_COUNT = 3;
    public static final int MIN_CHAR_COUNT = 15;
    public static final double MIN_UNIQUE_CHAR_RATIO = 0.35;
    public static final int MIN_LENGTH_FOR_RATIO_CHECK = 6;

    public static final Set<String> LOW_EFFORT_PHRASES = Set.of(
            "ok", "okay", "k", "kk", "yes", "no", "yeah", "yep", "nope",
            "idk", "dont know", "don't know", "i dont know", "i don't know",
            "not sure", "im not sure", "i am not sure", "dunno",
            "hmm", "hmmm", "done", "nothing", "test", "testing",
            "asdf", "asdfg", "asdfgh", "qwerty", "none", "na", "n/a",
            "skip", "idontknow", "whatever", "pass", "help"
    );

    public PreCheckResult check(String rawAnswer, String previousAnswer, String firstHint) {
        if (rawAnswer == null) {
            return PreCheckResult.nudge(buildNudgeMessage("Please write an answer before submitting.", firstHint));
        }

        String normalized = normalize(rawAnswer);

        // 1. Empty or whitespace-only
        if (normalized.isEmpty()) {
            return PreCheckResult.nudge(buildNudgeMessage("Try writing your thoughts step by step in your own words.", firstHint));
        }

        // 2. Contains no unicode letters (e.g. only numbers, punctuation, symbols, or emojis)
        if (!containsLetter(normalized)) {
            return PreCheckResult.nudge(buildNudgeMessage("Try explaining the steps using words rather than just symbols or numbers.", firstHint));
        }

        // 3. Repeated previous answer for this checkpoint
        if (previousAnswer != null) {
            String prevStripped = stripPunctuation(normalize(previousAnswer));
            String currStripped = stripPunctuation(normalized);
            if (!currStripped.isEmpty() && currStripped.equals(prevStripped)) {
                return PreCheckResult.nudge("You submitted the exact same answer as before. Try adding more detail or rethinking the steps in your own words.");
            }
        }

        // 4. Matches known low-effort set
        String strippedOfPunctuation = stripPunctuation(normalized);
        if (LOW_EFFORT_PHRASES.contains(strippedOfPunctuation) || LOW_EFFORT_PHRASES.contains(normalized)) {
            return PreCheckResult.nudge(buildNudgeMessage("Take a moment to describe what steps the computer should take.", firstHint));
        }

        // 5. Single character repeated or low unique character ratio (e.g. "aaaaaaa", "sdfsdfsdf")
        String lettersOnly = stripNonLetters(normalized);
        if (lettersOnly.isEmpty()) {
            return PreCheckResult.nudge(buildNudgeMessage("Try writing your answer in clear words.", firstHint));
        }

        long distinctCount = lettersOnly.chars().distinct().count();
        if (distinctCount <= 1) {
            return PreCheckResult.nudge(buildNudgeMessage("That doesn't look like a complete explanation. Try writing it step by step in your own words.", firstHint));
        }

        // For short inputs (e.g. 6 to 15 chars), check unique char ratio (catches "sdfsdfsdf", "abcabcabc")
        if (lettersOnly.length() >= MIN_LENGTH_FOR_RATIO_CHECK && lettersOnly.length() <= 15) {
            double ratio = (double) distinctCount / lettersOnly.length();
            if (ratio < MIN_UNIQUE_CHAR_RATIO) {
                return PreCheckResult.nudge(buildNudgeMessage("That doesn't look like a complete explanation. Try writing it step by step in your own words.", firstHint));
            }
        }

        // For longer strings, if distinct characters are extremely few (e.g. distinctCount < 4 for length >= 12)
        if (lettersOnly.length() >= 12 && distinctCount < 4) {
            return PreCheckResult.nudge(buildNudgeMessage("That doesn't look like a complete explanation. Try writing it step by step in your own words.", firstHint));
        }

        // 6. Word count and character length threshold
        String[] words = normalized.split(" ");
        if (words.length < MIN_WORD_COUNT && normalized.length() < MIN_CHAR_COUNT) {
            return PreCheckResult.nudge(buildNudgeMessage("Try expanding on your answer with a bit more detail.", firstHint));
        }

        return PreCheckResult.pass();
    }

    public static String normalize(String text) {
        if (text == null) return "";
        return text.trim().toLowerCase().replaceAll("\\s+", " ");
    }

    private static boolean containsLetter(String text) {
        for (int i = 0; i < text.length(); ) {
            int codePoint = text.codePointAt(i);
            if (Character.isLetter(codePoint)) {
                return true;
            }
            i += Character.charCount(codePoint);
        }
        return false;
    }

    private static String stripPunctuation(String text) {
        return text.replaceAll("[^\\p{L}\\s]", "").trim().replaceAll("\\s+", " ");
    }

    private static String stripNonLetters(String text) {
        return text.replaceAll("[^\\p{L}]", "");
    }

    private static String buildNudgeMessage(String defaultGuidance, String firstHint) {
        if (firstHint != null && !firstHint.isBlank()) {
            return defaultGuidance + " Hint: " + firstHint.trim();
        }
        return defaultGuidance;
    }
}
