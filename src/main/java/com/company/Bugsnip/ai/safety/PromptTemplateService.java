package com.company.Bugsnip.ai.safety;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Loads markdown prompt templates from classpath:prompts/*.md and performs
 * {{placeholder}} variable substitutions.
 */
@Slf4j
@Service
public class PromptTemplateService {

    private final Map<String, String> templateCache = new ConcurrentHashMap<>();

    /**
     * Loads a template from classpath:/prompts/{templateName}.md and renders it
     * by replacing {{placeholder}} keys with provided values.
     */
    public String render(String templateName, Map<String, Object> variables) {
        String template = loadTemplate(templateName);
        if (variables == null || variables.isEmpty()) {
            return template;
        }

        String rendered = template;
        for (Map.Entry<String, Object> entry : variables.entrySet()) {
            String placeholder = "{{" + entry.getKey() + "}}";
            String replacement = entry.getValue() != null ? String.valueOf(entry.getValue()) : "";
            rendered = rendered.replace(placeholder, replacement);
        }
        return rendered;
    }

    /**
     * Loads raw template content from classpath:/prompts/{templateName}.md (with or without .md extension).
     */
    public String loadTemplate(String templateName) {
        String normalizedName = templateName.endsWith(".md") ? templateName : templateName + ".md";
        return templateCache.computeIfAbsent(normalizedName, name -> {
            String path = "prompts/" + name;
            try {
                ClassPathResource resource = new ClassPathResource(path);
                if (!resource.exists()) {
                    throw new IllegalArgumentException("Prompt template not found at classpath: " + path);
                }
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                    return reader.lines().collect(Collectors.joining("\n"));
                }
            } catch (Exception e) {
                log.error("Failed to load prompt template from classpath: {}", path, e);
                throw new IllegalArgumentException("Could not load prompt template: " + path, e);
            }
        });
    }

    /**
     * Clears cached templates (useful for testing or dynamic reloads).
     */
    public void clearCache() {
        templateCache.clear();
    }
}
