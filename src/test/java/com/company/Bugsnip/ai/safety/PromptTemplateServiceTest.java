package com.company.Bugsnip.ai.safety;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PromptTemplateServiceTest {

    private final PromptTemplateService templateService = new PromptTemplateService();

    @Test
    @DisplayName("Should load and render ping.md template with placeholders")
    void rendersPingTemplate() {
        String rendered = templateService.render("ping", Map.of("message", "hello-smoke-test"));

        assertNotNull(rendered);
        assertTrue(rendered.contains("Echo the received test message: hello-smoke-test."));
        assertFalse(rendered.contains("{{message}}"));
    }

    @Test
    @DisplayName("Should handle missing or empty variables gracefully")
    void handlesMissingVariables() {
        String rendered = templateService.render("ping.md", Map.of());

        assertNotNull(rendered);
        assertTrue(rendered.contains("{{message}}"));
    }

    @Test
    @DisplayName("Should throw IllegalArgumentException when template does not exist")
    void throwsOnMissingTemplate() {
        assertThrows(IllegalArgumentException.class, () ->
                templateService.render("non_existent_template_xyz", Map.of()));
    }
}
