package com.company.Bugsnip.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSetter;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

import java.util.HashSet;
import java.util.Set;

/**
 * Dedicated DTO for PATCH /api/users/me/settings containing strictly editable preference fields.
 * Any user id, email, or role fields are ignored to prevent mass assignment.
 */
@Getter
@NoArgsConstructor
@EqualsAndHashCode
@ToString
@JsonIgnoreProperties(ignoreUnknown = true)
public class UpdateSettingsRequest {

    private String preferredLanguage;
    private Integer editorFontSize;
    private Integer tabSize;

    @JsonIgnore
    private final Set<String> presentFields = new HashSet<>();

    public UpdateSettingsRequest(String preferredLanguage, Integer editorFontSize, Integer tabSize) {
        if (preferredLanguage != null) {
            this.preferredLanguage = preferredLanguage;
            this.presentFields.add("preferredLanguage");
        }
        if (editorFontSize != null) {
            this.editorFontSize = editorFontSize;
            this.presentFields.add("editorFontSize");
        }
        if (tabSize != null) {
            this.tabSize = tabSize;
            this.presentFields.add("tabSize");
        }
    }

    @JsonSetter("preferredLanguage")
    public void setPreferredLanguage(String preferredLanguage) {
        this.preferredLanguage = preferredLanguage;
        this.presentFields.add("preferredLanguage");
    }

    @JsonSetter("editorFontSize")
    public void setEditorFontSize(Integer editorFontSize) {
        this.editorFontSize = editorFontSize;
        this.presentFields.add("editorFontSize");
    }

    @JsonSetter("tabSize")
    public void setTabSize(Integer tabSize) {
        this.tabSize = tabSize;
        this.presentFields.add("tabSize");
    }

    public boolean hasField(String fieldName) {
        return presentFields.contains(fieldName);
    }
}
