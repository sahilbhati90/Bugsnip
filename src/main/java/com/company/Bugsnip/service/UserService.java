package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.ProfileValidationException;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private static final int DISPLAY_NAME_MIN = 2;
    private static final int DISPLAY_NAME_MAX = 50;
    private static final int BIO_MAX = 200;
    private static final int COLLEGE_MAX = 100;
    private static final int BRANCH_MAX = 100;

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = findUser(id);
        return UserResponse.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile(Long userId) {
        User user = findUser(userId);
        return UserProfileResponse.fromEntity(user);
    }

    @Transactional
    public UserProfileResponse updateCurrentUserProfile(Long userId, UpdateProfileRequest request) {
        User user = findUser(userId);
        if (request == null) {
            return UserProfileResponse.fromEntity(user);
        }

        Map<String, String> errors = new LinkedHashMap<>();

        String cleanedDisplayName = null;
        if (request.hasField("displayName")) {
            cleanedDisplayName = sanitizeText(request.getDisplayName(), false);
            if (cleanedDisplayName == null || cleanedDisplayName.isEmpty()) {
                errors.put("displayName", "Display name cannot be blank");
            } else if (cleanedDisplayName.length() < DISPLAY_NAME_MIN || cleanedDisplayName.length() > DISPLAY_NAME_MAX) {
                errors.put("displayName", "Display name must be between 2 and 50 characters");
            }
        }

        String cleanedBio = null;
        if (request.hasField("bio")) {
            cleanedBio = sanitizeOptionalText(request.getBio(), true);
            if (cleanedBio != null && cleanedBio.length() > BIO_MAX) {
                errors.put("bio", "Bio must not exceed 200 characters");
            }
        }

        String cleanedCollege = null;
        if (request.hasField("college")) {
            cleanedCollege = sanitizeOptionalText(request.getCollege(), false);
            if (cleanedCollege != null && cleanedCollege.length() > COLLEGE_MAX) {
                errors.put("college", "College must not exceed 100 characters");
            }
        }

        String cleanedBranch = null;
        if (request.hasField("branch")) {
            cleanedBranch = sanitizeOptionalText(request.getBranch(), false);
            if (cleanedBranch != null && cleanedBranch.length() > BRANCH_MAX) {
                errors.put("branch", "Branch must not exceed 100 characters");
            }
        }

        Integer yearOfStudy = request.getYearOfStudy();
        if (request.hasField("yearOfStudy") && yearOfStudy != null && (yearOfStudy < 1 || yearOfStudy > 4)) {
            errors.put("yearOfStudy", "Year of study must be between 1 and 4");
        }

        if (!errors.isEmpty()) {
            throw new ProfileValidationException(errors);
        }

        if (request.hasField("displayName")) {
            user.setDisplayName(cleanedDisplayName);
            user.setName(cleanedDisplayName);
        } else if ((user.getDisplayName() == null || user.getDisplayName().isBlank()) && user.getName() != null) {
            String trimmedName = user.getName().trim();
            user.setDisplayName(trimmedName.length() > DISPLAY_NAME_MAX
                    ? trimmedName.substring(0, DISPLAY_NAME_MAX)
                    : trimmedName);
        }

        if (request.hasField("bio")) {
            user.setBio(cleanedBio);
        }
        if (request.hasField("college")) {
            user.setCollege(cleanedCollege);
        }
        if (request.hasField("branch")) {
            user.setBranch(cleanedBranch);
        }
        if (request.hasField("yearOfStudy")) {
            user.setYearOfStudy(yearOfStudy);
        }

        User saved = userRepository.save(user);
        return UserProfileResponse.fromEntity(saved);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
    }

    static String sanitizeOptionalText(String raw, boolean preserveNewlines) {
        String cleaned = sanitizeText(raw, preserveNewlines);
        return (cleaned == null || cleaned.isEmpty()) ? null : cleaned;
    }

    /**
     * Strips script/style blocks, HTML tags, and control characters, then trims surrounding whitespace.
     */
    static String sanitizeText(String raw, boolean preserveNewlines) {
        if (raw == null) {
            return null;
        }
        String cleaned = raw.replaceAll("(?is)<(script|style)\\b[^>]*>.*?(</\\1>|$)", "");
        cleaned = cleaned.replaceAll("<[^>]+>", "");
        if (preserveNewlines) {
            cleaned = cleaned.replace("\r\n", "\n").replace("\r", "\n");
            cleaned = cleaned.replaceAll("[\\p{Cntrl}&&[^\n]]", "");
        } else {
            cleaned = cleaned.replaceAll("\\p{Cntrl}", " ");
        }
        return cleaned.trim();
    }
}
