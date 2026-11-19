package com.company.Bugsnip.ai.safety;

import com.company.Bugsnip.config.AiProperties;
import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

/**
 * Sanitizes and encapsulates untrusted learner input before prompt construction.
 * Ensures:
 * - Length is capped (default 2000 chars, configurable).
 * - Harmful control characters are stripped.
 * - Delimiter injection attempts (e.g. </learner_answer>) are neutralized.
 * - Encapsulated within <learner_answer>...</learner_answer> tags.
 */
@Component
public class PromptSafety {

    public static final int DEFAULT_MAX_LENGTH = 2000;
    public static final String DELIMITER_OPEN = "<learner_answer>";
    public static final String DELIMITER_CLOSE = "</learner_answer>";

    // Strips ASCII control chars 0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F, 0x7F while preserving \t, \n, \r
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");

    // Matches any opening or closing learner_answer tag case-insensitively with optional spaces
    private static final Pattern DELIMITER_INJECTION = Pattern.compile("(?i)<\\s*(/)?\\s*learner_answer\\s*>", Pattern.CASE_INSENSITIVE);

    private final AiProperties aiProperties;

    @org.springframework.beans.factory.annotation.Autowired
    public PromptSafety(AiProperties aiProperties) {
        this.aiProperties = aiProperties != null ? aiProperties : new AiProperties();
    }

    /**
     * Default constructor for non-Spring unit tests.
     */
    public PromptSafety() {
        this(new AiProperties());
    }

    /**
     * Sanitizes and wraps the learner text using configured max length.
     */
    public String wrapLearnerText(String rawText) {
        int maxLength = aiProperties != null && aiProperties.getSafety() != null
                ? aiProperties.getSafety().getMaxLearnerTextLength()
                : DEFAULT_MAX_LENGTH;
        return wrapLearnerText(rawText, maxLength);
    }

    /**
     * Sanitizes and wraps the learner text with an explicit max length.
     */
    public String wrapLearnerText(String rawText, int maxLength) {
        if (rawText == null) {
            rawText = "";
        }

        // 1. Trim leading and trailing whitespace
        String sanitized = rawText.trim();

        // 2. Strip non-printable control characters
        sanitized = CONTROL_CHARS.matcher(sanitized).replaceAll("");

        // 3. Cap length
        if (maxLength > 0 && sanitized.length() > maxLength) {
            sanitized = sanitized.substring(0, maxLength).trim();
        }

        // 4. Neutralize delimiter injection attacks
        sanitized = DELIMITER_INJECTION.matcher(sanitized).replaceAll(match -> {
            boolean isClosing = match.group(1) != null;
            return isClosing ? "[/learner_answer]" : "[learner_answer]";
        });

        // 5. Wrap in safe delimiters
        return DELIMITER_OPEN + sanitized + DELIMITER_CLOSE;
    }
}
