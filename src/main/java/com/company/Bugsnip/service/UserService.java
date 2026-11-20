package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.request.DeleteAccountRequest;
import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.request.UpdateSettingsRequest;
import com.company.Bugsnip.dto.response.UserDataExportResponse;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.dto.response.UserSettingsResponse;
import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.TutorInteraction;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.entity.UserPreference;
import com.company.Bugsnip.exception.ProfileValidationException;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.exception.SettingsValidationException;
import com.company.Bugsnip.repository.EmailVerificationCodeRepository;
import com.company.Bugsnip.repository.PasswordResetCodeRepository;
import com.company.Bugsnip.repository.PasswordResetTokenRepository;
import com.company.Bugsnip.repository.SubmissionRepository;
import com.company.Bugsnip.repository.TutorInteractionRepository;
import com.company.Bugsnip.repository.UserPreferenceRepository;
import com.company.Bugsnip.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private static final int DISPLAY_NAME_MIN = 2;
    private static final int DISPLAY_NAME_MAX = 50;
    private static final int BIO_MAX = 200;
    private static final int COLLEGE_MAX = 100;
    private static final int BRANCH_MAX = 100;

    private static final Set<String> SUPPORTED_LANGUAGES = Set.of("python", "java", "cpp", "javascript");

    private final UserRepository userRepository;
    private final UserPreferenceRepository userPreferenceRepository;
    private final SubmissionRepository submissionRepository;
    private final TutorInteractionRepository tutorInteractionRepository;
    private final EmailVerificationCodeRepository emailVerificationCodeRepository;
    private final PasswordResetCodeRepository passwordResetCodeRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AuthService authService;
    private final RateLimiterService rateLimiterService;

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
            } else if (cleanedDisplayName.length() < DISPLAY_NAME_MIN
                    || cleanedDisplayName.length() > DISPLAY_NAME_MAX) {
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

    @Transactional(readOnly = true)
    public UserSettingsResponse getUserSettings(Long userId) {
        User user = findUser(userId);
        UserPreference preference = userPreferenceRepository.findByUserId(userId).orElse(null);
        return UserSettingsResponse.from(user, preference);
    }

    @Transactional
    public UserSettingsResponse updateUserSettings(Long userId, UpdateSettingsRequest request) {
        User user = findUser(userId);
        if (request == null) {
            UserPreference preference = userPreferenceRepository.findByUserId(userId).orElse(null);
            return UserSettingsResponse.from(user, preference);
        }

        Map<String, String> errors = new LinkedHashMap<>();

        String preferredLanguage = null;
        if (request.hasField("preferredLanguage")) {
            preferredLanguage = request.getPreferredLanguage();
            if (preferredLanguage == null || preferredLanguage.isBlank()) {
                errors.put("preferredLanguage", "Preferred language cannot be blank");
            } else {
                preferredLanguage = preferredLanguage.trim().toLowerCase(Locale.ROOT);
                if (!SUPPORTED_LANGUAGES.contains(preferredLanguage)) {
                    errors.put("preferredLanguage", "Preferred language must be one of: python, java, cpp, javascript");
                }
            }
        }

        Integer editorFontSize = null;
        if (request.hasField("editorFontSize")) {
            editorFontSize = request.getEditorFontSize();
            if (editorFontSize == null || editorFontSize < 12 || editorFontSize > 20) {
                errors.put("editorFontSize", "Editor font size must be between 12 and 20");
            }
        }

        Integer tabSize = null;
        if (request.hasField("tabSize")) {
            tabSize = request.getTabSize();
            if (tabSize == null || (tabSize != 2 && tabSize != 4)) {
                errors.put("tabSize", "Tab size must be 2 or 4");
            }
        }

        if (!errors.isEmpty()) {
            throw new SettingsValidationException(errors);
        }

        UserPreference preference = userPreferenceRepository.findByUserId(userId)
                .orElseGet(() -> UserPreference.builder()
                        .user(user)
                        .preferredLanguage(UserPreference.DEFAULT_PREFERRED_LANGUAGE)
                        .editorFontSize(UserPreference.DEFAULT_FONT_SIZE)
                        .tabSize(UserPreference.DEFAULT_TAB_SIZE)
                        .build());

        if (request.hasField("preferredLanguage")) {
            preference.setPreferredLanguage(preferredLanguage);
        }
        if (request.hasField("editorFontSize")) {
            preference.setEditorFontSize(editorFontSize);
        }
        if (request.hasField("tabSize")) {
            preference.setTabSize(tabSize);
        }

        UserPreference saved = userPreferenceRepository.save(preference);
        return UserSettingsResponse.from(user, saved);
    }

    @Transactional(readOnly = true)
    public UserDataExportResponse exportUserData(Long userId) {
        User user = findUser(userId);
        UserPreference preference = userPreferenceRepository.findByUserId(userId).orElse(null);
        List<Submission> submissions = submissionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<TutorInteraction> interactions = tutorInteractionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return UserDataExportResponse.from(user, preference, submissions, interactions);
    }

    @Transactional
    public void deleteUserAccount(
            Long userId,
            DeleteAccountRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        User user = findUser(userId);

        if (request == null || request.getConfirmationEmail() == null || request.getConfirmationEmail().isBlank()) {
            throw new SettingsValidationException("confirmationEmail", "Confirmation email is required");
        }

        String inputEmail = request.getConfirmationEmail().trim();
        String userEmail = user.getEmail().trim();
        if (!inputEmail.equalsIgnoreCase(userEmail)) {
            throw new SettingsValidationException("confirmationEmail",
                    "Confirmation email does not match your account email.");
        }

        // Atomically delete all user-owned data in a single transaction
        userPreferenceRepository.deleteByUser(user);
        emailVerificationCodeRepository.deleteByUser(user);
        passwordResetCodeRepository.deleteByUser(user);
        passwordResetTokenRepository.deleteByUser(user);
        submissionRepository.deleteByUserId(user.getId());
        tutorInteractionRepository.deleteByUserId(user.getId());
        userRepository.delete(user);

        rateLimiterService.resetForUser(userId);
        log.info("User ID {} permanently deleted account.", userId);

        // Invalidate session and clear auth cookies
        authService.logout(httpRequest, httpResponse);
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
     * Strips script/style blocks, HTML tags, and control characters, then trims
     * surrounding whitespace.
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
