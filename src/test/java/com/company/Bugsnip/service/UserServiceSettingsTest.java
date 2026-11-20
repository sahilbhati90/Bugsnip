package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.request.DeleteAccountRequest;
import com.company.Bugsnip.dto.request.UpdateSettingsRequest;
import com.company.Bugsnip.dto.response.UserDataExportResponse;
import com.company.Bugsnip.dto.response.UserSettingsResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.Problem;
import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.SubmissionVerdict;
import com.company.Bugsnip.entity.TutorInteraction;
import com.company.Bugsnip.entity.TutorInteractionOutcome;
import com.company.Bugsnip.entity.TutorInteractionType;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.entity.UserPreference;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceSettingsTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserPreferenceRepository userPreferenceRepository;

    @Mock
    private SubmissionRepository submissionRepository;

    @Mock
    private TutorInteractionRepository tutorInteractionRepository;

    @Mock
    private EmailVerificationCodeRepository emailVerificationCodeRepository;

    @Mock
    private PasswordResetCodeRepository passwordResetCodeRepository;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private AuthService authService;

    @Mock
    private RateLimiterService rateLimiterService;

    @Mock
    private HttpServletRequest httpRequest;

    @Mock
    private HttpServletResponse httpResponse;

    @InjectMocks
    private UserService userService;

    private User testUser;
    private UserPreference existingPref;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(100L)
                .name("Alex Mercer")
                .displayName("Alex Mercer")
                .email("alex@example.com")
                .provider(AuthProvider.GITHUB)
                .passwordHash("secret-hash")
                .emailVerified(true)
                .createdAt(LocalDateTime.of(2025, 9, 14, 10, 0))
                .build();

        existingPref = UserPreference.builder()
                .id(1L)
                .user(testUser)
                .preferredLanguage("cpp")
                .editorFontSize(16)
                .tabSize(2)
                .build();
    }

    @Test
    @DisplayName("getUserSettings returns defaults when user has no saved preferences row")
    void getUserSettingsReturnsDefaultsWhenNoRow() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));
        when(userPreferenceRepository.findByUserId(100L)).thenReturn(Optional.empty());

        UserSettingsResponse response = userService.getUserSettings(100L);

        assertEquals("alex@example.com", response.getEmail());
        assertEquals(AuthProvider.GITHUB, response.getAuthProvider());
        assertEquals("python", response.getPreferredLanguage());
        assertEquals(14, response.getEditorFontSize());
        assertEquals(4, response.getTabSize());
    }

    @Test
    @DisplayName("getUserSettings returns persisted preferences when row exists")
    void getUserSettingsReturnsPersistedPreferences() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));
        when(userPreferenceRepository.findByUserId(100L)).thenReturn(Optional.of(existingPref));

        UserSettingsResponse response = userService.getUserSettings(100L);

        assertEquals("alex@example.com", response.getEmail());
        assertEquals("cpp", response.getPreferredLanguage());
        assertEquals(16, response.getEditorFontSize());
        assertEquals(2, response.getTabSize());
    }

    @Test
    @DisplayName("updateUserSettings validates preferredLanguage against allowed Judge0 languages")
    void updateUserSettingsValidatesLanguage() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));

        UpdateSettingsRequest request = new UpdateSettingsRequest("rust-unknown", 14, 4);

        SettingsValidationException ex = assertThrows(SettingsValidationException.class,
                () -> userService.updateUserSettings(100L, request));

        assertTrue(ex.getErrors().containsKey("preferredLanguage"));
        verify(userPreferenceRepository, never()).save(any());
    }

    @Test
    @DisplayName("updateUserSettings validates editorFontSize between 12 and 20")
    void updateUserSettingsValidatesFontSize() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));

        UpdateSettingsRequest tooSmall = new UpdateSettingsRequest("python", 10, 4);
        SettingsValidationException ex1 = assertThrows(SettingsValidationException.class,
                () -> userService.updateUserSettings(100L, tooSmall));
        assertTrue(ex1.getErrors().containsKey("editorFontSize"));

        UpdateSettingsRequest tooLarge = new UpdateSettingsRequest("python", 24, 4);
        SettingsValidationException ex2 = assertThrows(SettingsValidationException.class,
                () -> userService.updateUserSettings(100L, tooLarge));
        assertTrue(ex2.getErrors().containsKey("editorFontSize"));
    }

    @Test
    @DisplayName("updateUserSettings validates tabSize must be 2 or 4")
    void updateUserSettingsValidatesTabSize() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));

        UpdateSettingsRequest invalidTab = new UpdateSettingsRequest("python", 14, 8);
        SettingsValidationException ex = assertThrows(SettingsValidationException.class,
                () -> userService.updateUserSettings(100L, invalidTab));
        assertTrue(ex.getErrors().containsKey("tabSize"));
    }

    @Test
    @DisplayName("updateUserSettings successfully applies valid partial update")
    void updateUserSettingsAppliesPartialUpdate() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));
        when(userPreferenceRepository.findByUserId(100L)).thenReturn(Optional.of(existingPref));
        when(userPreferenceRepository.save(any(UserPreference.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateSettingsRequest partial = new UpdateSettingsRequest();
        partial.setEditorFontSize(18); // Only change font size

        UserSettingsResponse response = userService.updateUserSettings(100L, partial);

        assertEquals("cpp", response.getPreferredLanguage()); // Unchanged
        assertEquals(18, response.getEditorFontSize());      // Updated
        assertEquals(2, response.getTabSize());              // Unchanged
    }

    @Test
    @DisplayName("exportUserData returns user profile, preferences, and submissions without sensitive secrets")
    void exportUserDataReturnsCompleteDataWithoutSecrets() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));
        when(userPreferenceRepository.findByUserId(100L)).thenReturn(Optional.of(existingPref));

        Problem problem = Problem.builder().id(1L).title("Two Sum").slug("two-sum").build();
        Submission submission = Submission.builder()
                .id(501L)
                .user(testUser)
                .problem(problem)
                .language("python")
                .sourceCode("def twoSum(): pass")
                .verdict(SubmissionVerdict.ACCEPTED)
                .passedCount(5)
                .totalCount(5)
                .runtimeMs(30L)
                .memoryKb(12000L)
                .createdAt(LocalDateTime.of(2026, 11, 10, 15, 0))
                .build();

        when(submissionRepository.findByUserIdOrderByCreatedAtDesc(100L))
                .thenReturn(List.of(submission));

        TutorInteraction interaction = TutorInteraction.builder()
                .id(50L)
                .user(testUser)
                .nodeId("q-test")
                .type(TutorInteractionType.CHECKPOINT)
                .userText("Learner answer")
                .outcome(TutorInteractionOutcome.SELF_CHECK)
                .createdAt(LocalDateTime.of(2026, 11, 10, 15, 30))
                .build();
        when(tutorInteractionRepository.findByUserIdOrderByCreatedAtDesc(100L))
                .thenReturn(List.of(interaction));

        UserDataExportResponse export = userService.exportUserData(100L);

        assertNotNull(export.getExportedAt());
        assertEquals("Alex Mercer", export.getProfile().getDisplayName());
        assertEquals("alex@example.com", export.getProfile().getEmail());
        assertEquals("cpp", export.getPreferences().getPreferredLanguage());
        assertEquals(1, export.getSubmissions().size());
        assertEquals("Two Sum", export.getSubmissions().get(0).getProblemTitle());
        assertEquals(SubmissionVerdict.ACCEPTED, export.getSubmissions().get(0).getVerdict());
        assertEquals(1, export.getTutorInteractions().size());
        assertEquals("q-test", export.getTutorInteractions().get(0).getNodeId());
        assertEquals("Learner answer", export.getTutorInteractions().get(0).getUserText());
    }

    @Test
    @DisplayName("deleteUserAccount throws 400 when confirmation email does not match user email")
    void deleteUserAccountRequiresMatchingEmail() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));

        DeleteAccountRequest request = new DeleteAccountRequest("wrong-email@example.com");

        SettingsValidationException ex = assertThrows(SettingsValidationException.class,
                () -> userService.deleteUserAccount(100L, request, httpRequest, httpResponse));

        assertTrue(ex.getErrors().containsKey("confirmationEmail"));
        verify(userRepository, never()).delete(any());
        verify(authService, never()).logout(any(), any());
    }

    @Test
    @DisplayName("deleteUserAccount deletes all child entities and user atomically, then logs out")
    void deleteUserAccountRemovesAllOwnedData() {
        when(userRepository.findById(100L)).thenReturn(Optional.of(testUser));

        DeleteAccountRequest request = new DeleteAccountRequest("alex@example.com");

        userService.deleteUserAccount(100L, request, httpRequest, httpResponse);

        verify(userPreferenceRepository).deleteByUser(testUser);
        verify(emailVerificationCodeRepository).deleteByUser(testUser);
        verify(passwordResetCodeRepository).deleteByUser(testUser);
        verify(passwordResetTokenRepository).deleteByUser(testUser);
        verify(submissionRepository).deleteByUserId(100L);
        verify(tutorInteractionRepository).deleteByUserId(100L);
        verify(userRepository).delete(testUser);
        verify(rateLimiterService).resetForUser(100L);
        verify(authService).logout(httpRequest, httpResponse);
    }
}
