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
 * Dedicated DTO for PATCH /api/users/me containing strictly editable profile fields.
 * Unknown/protected fields (id, email, authProvider, roles, avatarUrl) are ignored to prevent mass assignment.
 */
@Getter
@NoArgsConstructor
@EqualsAndHashCode
@ToString
@JsonIgnoreProperties(ignoreUnknown = true)
public class UpdateProfileRequest {

    private String displayName;
    private String bio;
    private String college;
    private String branch;
    private Integer yearOfStudy;

    @JsonIgnore
    private final Set<String> presentFields = new HashSet<>();

    @JsonSetter("displayName")
    public void setDisplayName(String displayName) {
        this.displayName = displayName;
        this.presentFields.add("displayName");
    }

    @JsonSetter("bio")
    public void setBio(String bio) {
        this.bio = bio;
        this.presentFields.add("bio");
    }

    @JsonSetter("college")
    public void setCollege(String college) {
        this.college = college;
        this.presentFields.add("college");
    }

    @JsonSetter("branch")
    public void setBranch(String branch) {
        this.branch = branch;
        this.presentFields.add("branch");
    }

    @JsonSetter("yearOfStudy")
    public void setYearOfStudy(Integer yearOfStudy) {
        this.yearOfStudy = yearOfStudy;
        this.presentFields.add("yearOfStudy");
    }

    public boolean hasField(String fieldName) {
        return presentFields.contains(fieldName);
    }
}

