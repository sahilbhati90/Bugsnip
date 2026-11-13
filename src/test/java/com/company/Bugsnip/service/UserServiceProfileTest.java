package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.request.UpdateProfileRequest;
import com.company.Bugsnip.dto.response.UserProfileResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.ProfileValidationException;
import com.company.Bugsnip.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceProfileTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserService userService;

    private User existingUser;

    @BeforeEach
    void setUp() {
        existingUser = User.builder()
                .id(42L)
                .name("Alex Rivera")
                .displayName("Alex Rivera")
                .email("alex@example.com")
                .avatarUrl("https://lh3.googleusercontent.com/avatar.png")
                .provider(AuthProvider.GOOGLE)
                .bio("Initial bio")
                .college("NIT Trichy")
                .branch("Computer Science")
                .yearOfStudy(3)
                .emailVerified(true)
                .createdAt(LocalDateTime.of(2026, 10, 15, 12, 0))
                .build();
    }

    @Test
    @DisplayName("GET profile falls back displayName to name when display_name column is null")
    void getProfileFallsBackToName() {
        existingUser.setDisplayName(null);
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));

        UserProfileResponse response = userService.getCurrentUserProfile(42L);

        assertEquals(42L, response.getId());
        assertEquals("Alex Rivera", response.getDisplayName());
        assertEquals("alex@example.com", response.getEmail());
        assertEquals(AuthProvider.GOOGLE, response.getAuthProvider());
        assertEquals("https://lh3.googleusercontent.com/avatar.png", response.getAvatarUrl());
        assertEquals(3, response.getYearOfStudy());
        assertNotNull(response.getCreatedAt());
    }

    @Test
    @DisplayName("Partial PATCH updates only provided fields and strips HTML tags")
    void partialPatchUpdatesOnlyProvidedFieldsAndStripsHtml() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setDisplayName("  <b>Alex</b> Updated  ");
        request.setBio("<script>alert(1)</script>Building tools\nLine 2");

        UserProfileResponse response = userService.updateCurrentUserProfile(42L, request);

        assertEquals("Alex Updated", response.getDisplayName());
        assertEquals("Alex Updated", existingUser.getName());
        assertEquals("Building tools\nLine 2", response.getBio());
        // Omitted fields remain intact
        assertEquals("NIT Trichy", response.getCollege());
        assertEquals("Computer Science", response.getBranch());
        assertEquals(3, response.getYearOfStudy());
    }

    @Test
    @DisplayName("PATCH clears optional fields when blank or null is explicitly sent")
    void patchClearsOptionalFields() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setBio("   ");
        request.setCollege("");
        request.setYearOfStudy(null);

        UserProfileResponse response = userService.updateCurrentUserProfile(42L, request);

        assertNull(response.getBio());
        assertNull(response.getCollege());
        assertNull(response.getYearOfStudy());
        assertEquals("Computer Science", response.getBranch());
    }

    @Test
    @DisplayName("Validation rejects blank/short/long displayName, oversized strings, and invalid yearOfStudy")
    void validationCollectsPerFieldErrors() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));

        UpdateProfileRequest badLengthReq = new UpdateProfileRequest();
        badLengthReq.setDisplayName("A");
        badLengthReq.setBio("x".repeat(201));
        badLengthReq.setCollege("c".repeat(101));
        badLengthReq.setBranch("b".repeat(101));
        badLengthReq.setYearOfStudy(5);

        ProfileValidationException ex = assertThrows(
                ProfileValidationException.class,
                () -> userService.updateCurrentUserProfile(42L, badLengthReq)
        );

        assertTrue(ex.getErrors().containsKey("displayName"));
        assertTrue(ex.getErrors().containsKey("bio"));
        assertTrue(ex.getErrors().containsKey("college"));
        assertTrue(ex.getErrors().containsKey("branch"));
        assertTrue(ex.getErrors().containsKey("yearOfStudy"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Validation rejects displayName that becomes blank after stripping HTML/script")
    void validationRejectsHtmlOnlyDisplayName() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));

        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setDisplayName(" <script>alert(1)</script>  ");

        ProfileValidationException ex = assertThrows(
                ProfileValidationException.class,
                () -> userService.updateCurrentUserProfile(42L, req)
        );

        assertEquals("Display name cannot be blank", ex.getErrors().get("displayName"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Validation rejects yearOfStudy < 1 and displayName > 50")
    void validationRejectsZeroYearAndLongDisplayName() {
        when(userRepository.findById(42L)).thenReturn(Optional.of(existingUser));

        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setDisplayName("n".repeat(51));
        req.setYearOfStudy(0);

        ProfileValidationException ex = assertThrows(
                ProfileValidationException.class,
                () -> userService.updateCurrentUserProfile(42L, req)
        );

        assertTrue(ex.getErrors().containsKey("displayName"));
        assertTrue(ex.getErrors().containsKey("yearOfStudy"));
    }
}

