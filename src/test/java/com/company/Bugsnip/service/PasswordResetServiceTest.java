package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.response.MessageResponse;
import com.company.Bugsnip.dto.response.VerifyResetCodeResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.PasswordResetCode;
import com.company.Bugsnip.entity.PasswordResetToken;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.PasswordResetException;
import com.company.Bugsnip.repository.PasswordResetCodeRepository;
import com.company.Bugsnip.repository.PasswordResetTokenRepository;
import com.company.Bugsnip.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private PasswordResetCodeRepository resetCodeRepository;

    @Mock
    private PasswordResetTokenRepository resetTokenRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private PasswordResetService resetService;

    private User localUser;
    private User oauthUser;

    @BeforeEach
    void setUp() {
        localUser = User.builder()
                .id(1L)
                .email("alex@example.com")
                .name("Alex")
                .passwordHash("$2a$10$oldhashedpassword")
                .provider(AuthProvider.LOCAL)
                .emailVerified(true)
                .build();

        oauthUser = User.builder()
                .id(2L)
                .email("oauth@example.com")
                .name("OAuth User")
                .passwordHash(null)
                .provider(AuthProvider.GOOGLE)
                .emailVerified(true)
                .build();
    }

    @Test
    @DisplayName("Request password reset generates 6-digit code and dispatches email for eligible account")
    void testRequestPasswordResetEligibleAccount() {
        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$10$hashedcode");

        MessageResponse response = resetService.requestPasswordReset("alex@example.com");

        assertNotNull(response);
        assertEquals("alex@example.com", response.getEmail());

        ArgumentCaptor<PasswordResetCode> codeCaptor = ArgumentCaptor.forClass(PasswordResetCode.class);
        verify(resetCodeRepository).save(codeCaptor.capture());
        PasswordResetCode saved = codeCaptor.getValue();
        assertEquals("$2a$10$hashedcode", saved.getCodeHash());
        assertEquals(0, saved.getAttempts());
        assertTrue(saved.getExpiresAt().isAfter(LocalDateTime.now().plusMinutes(9)));

        verify(emailService).sendPasswordResetCode(eq("alex@example.com"), eq("Alex"), anyString());
    }

    @Test
    @DisplayName("Request password reset for non-existent email returns generic response without sending email (anti-enumeration)")
    void testRequestPasswordResetNonExistentEmail() {
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        MessageResponse response = resetService.requestPasswordReset("unknown@example.com");

        assertNotNull(response);
        assertTrue(response.getMessage().contains("If an eligible account with that email exists"));
        verify(resetCodeRepository, never()).save(any());
        verify(emailService, never()).sendPasswordResetCode(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Request password reset for OAuth-only account (passwordHash=null) sends social sign-in notice instead of code")
    void testRequestPasswordResetOAuthAccount() {
        when(userRepository.findByEmail("oauth@example.com")).thenReturn(Optional.of(oauthUser));

        MessageResponse response = resetService.requestPasswordReset("oauth@example.com");

        assertNotNull(response);
        assertTrue(response.getMessage().contains("If an eligible account with that email exists"));
        verify(resetCodeRepository, never()).save(any());
        verify(emailService).sendOAuthAccountNotice(eq("oauth@example.com"), eq("OAuth User"), eq("Google"));
        verify(emailService, never()).sendPasswordResetCode(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Request password reset enforces 60-second cooldown")
    void testRequestPasswordResetCooldownEnforced() {
        PasswordResetCode existingCode = PasswordResetCode.builder()
                .user(localUser)
                .codeHash("$2a$10$hash")
                .lastSentAt(LocalDateTime.now().minusSeconds(20))
                .expiresAt(LocalDateTime.now().plusMinutes(9))
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(existingCode));

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.requestPasswordReset("alex@example.com")
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertEquals("RESEND_COOLDOWN", ex.getErrorCode());
        assertNotNull(ex.getSecondsRemaining());
        assertTrue(ex.getSecondsRemaining() > 0 && ex.getSecondsRemaining() <= 41);
    }

    @Test
    @DisplayName("Resend replaces old code when cooldown has passed")
    void testRequestPasswordResetResendReplacesOldCode() {
        PasswordResetCode existingCode = PasswordResetCode.builder()
                .id(10L)
                .user(localUser)
                .codeHash("$2a$10$oldcodehash")
                .lastSentAt(LocalDateTime.now().minusSeconds(65))
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .attempts(2)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(existingCode));
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$10$newcodehash");

        resetService.requestPasswordReset("alex@example.com");

        verify(resetCodeRepository).save(existingCode);
        assertEquals("$2a$10$newcodehash", existingCode.getCodeHash());
        assertEquals(0, existingCode.getAttempts(), "Attempts counter should reset on fresh code");
    }

    @Test
    @DisplayName("Verify valid reset code deletes code and returns a single-use reset token")
    void testVerifyResetCodeSuccess() {
        PasswordResetCode codeRecord = PasswordResetCode.builder()
                .id(5L)
                .user(localUser)
                .codeHash("$2a$10$correcthash")
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .attempts(0)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(codeRecord));
        when(passwordEncoder.matches("123456", "$2a$10$correcthash")).thenReturn(true);

        VerifyResetCodeResponse response = resetService.verifyResetCode("alex@example.com", "123456");

        assertNotNull(response);
        assertNotNull(response.getResetToken());
        assertFalse(response.getResetToken().isBlank());

        verify(resetCodeRepository).delete(codeRecord);
        verify(resetTokenRepository).save(any(PasswordResetToken.class));
    }

    @Test
    @DisplayName("Verify wrong reset code increments attempts and throws INVALID_CODE")
    void testVerifyResetCodeWrongCodeIncrementsAttempts() {
        PasswordResetCode codeRecord = PasswordResetCode.builder()
                .id(5L)
                .user(localUser)
                .codeHash("$2a$10$correcthash")
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .attempts(1)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(codeRecord));
        when(passwordEncoder.matches("999999", "$2a$10$correcthash")).thenReturn(false);

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.verifyResetCode("alex@example.com", "999999")
        );

        assertEquals("INVALID_CODE", ex.getErrorCode());
        assertEquals(2, codeRecord.getAttempts());
        verify(resetCodeRepository).save(codeRecord);
    }

    @Test
    @DisplayName("Verify code reaches 5 wrong attempts and is invalidated with TOO_MANY_ATTEMPTS")
    void testVerifyResetCodeMaxAttemptsInvalidated() {
        PasswordResetCode codeRecord = PasswordResetCode.builder()
                .id(5L)
                .user(localUser)
                .codeHash("$2a$10$correcthash")
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .attempts(4)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(codeRecord));
        when(passwordEncoder.matches("000000", "$2a$10$correcthash")).thenReturn(false);

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.verifyResetCode("alex@example.com", "000000")
        );

        assertEquals("TOO_MANY_ATTEMPTS", ex.getErrorCode());
        verify(resetCodeRepository).delete(codeRecord);
    }

    @Test
    @DisplayName("Verify expired reset code is deleted and throws CODE_EXPIRED")
    void testVerifyResetCodeExpired() {
        PasswordResetCode codeRecord = PasswordResetCode.builder()
                .id(5L)
                .user(localUser)
                .codeHash("$2a$10$correcthash")
                .expiresAt(LocalDateTime.now().minusMinutes(1))
                .attempts(0)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetCodeRepository.findByUser(localUser)).thenReturn(Optional.of(codeRecord));

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.verifyResetCode("alex@example.com", "123456")
        );

        assertEquals("CODE_EXPIRED", ex.getErrorCode());
        verify(resetCodeRepository).delete(codeRecord);
    }

    @Test
    @DisplayName("Reset password succeeds, updates password hash, marks token used, and invalidates sessions")
    void testResetPasswordSuccess() {
        String rawToken = "sample-32-byte-secure-reset-token";
        String tokenHash = PasswordResetService.hashToken(rawToken);

        PasswordResetToken tokenRecord = PasswordResetToken.builder()
                .id(100L)
                .user(localUser)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .used(false)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetTokenRepository.findByUserAndTokenHash(localUser, tokenHash)).thenReturn(Optional.of(tokenRecord));
        when(passwordEncoder.matches("NewSecret123!", "$2a$10$oldhashedpassword")).thenReturn(false);
        when(passwordEncoder.encode("NewSecret123!")).thenReturn("$2a$10$newhashedpassword");

        MessageResponse response = resetService.resetPassword("alex@example.com", rawToken, "NewSecret123!");

        assertNotNull(response);
        assertTrue(tokenRecord.isUsed(), "Reset token must be marked used");
        assertEquals("$2a$10$newhashedpassword", localUser.getPasswordHash());
        assertNotNull(localUser.getPasswordChangedAt(), "passwordChangedAt must be recorded");

        verify(resetCodeRepository).deleteByUser(localUser);
        verify(userRepository).save(localUser);
        verify(emailService).sendPasswordChangedNotice(eq("alex@example.com"), eq("Alex"));
    }

    @Test
    @DisplayName("Reset password rejects using the same password as current")
    void testResetPasswordRejectsSamePassword() {
        String rawToken = "sample-32-byte-secure-reset-token";
        String tokenHash = PasswordResetService.hashToken(rawToken);

        PasswordResetToken tokenRecord = PasswordResetToken.builder()
                .id(100L)
                .user(localUser)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .used(false)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetTokenRepository.findByUserAndTokenHash(localUser, tokenHash)).thenReturn(Optional.of(tokenRecord));
        when(passwordEncoder.matches("OldPassword123!", "$2a$10$oldhashedpassword")).thenReturn(true);

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.resetPassword("alex@example.com", rawToken, "OldPassword123!")
        );

        assertEquals("SAME_PASSWORD", ex.getErrorCode());
        assertFalse(tokenRecord.isUsed());
    }

    @Test
    @DisplayName("Reset password rejects already-used token (single-use enforcement)")
    void testResetPasswordRejectsAlreadyUsedToken() {
        String rawToken = "sample-32-byte-secure-reset-token";
        String tokenHash = PasswordResetService.hashToken(rawToken);

        PasswordResetToken tokenRecord = PasswordResetToken.builder()
                .id(100L)
                .user(localUser)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .used(true) // already used!
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetTokenRepository.findByUserAndTokenHash(localUser, tokenHash)).thenReturn(Optional.of(tokenRecord));

        PasswordResetException ex = assertThrows(PasswordResetException.class, () ->
                resetService.resetPassword("alex@example.com", rawToken, "NewSecret123!")
        );

        assertEquals("INVALID_OR_EXPIRED_TOKEN", ex.getErrorCode());
    }

    @Test
    @DisplayName("Reset password on unverified email marks emailVerified = true")
    void testResetPasswordMarksUnverifiedAccountAsVerified() {
        localUser.setEmailVerified(false);
        String rawToken = "sample-token";
        String tokenHash = PasswordResetService.hashToken(rawToken);

        PasswordResetToken tokenRecord = PasswordResetToken.builder()
                .id(101L)
                .user(localUser)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(8))
                .used(false)
                .build();

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(localUser));
        when(resetTokenRepository.findByUserAndTokenHash(localUser, tokenHash)).thenReturn(Optional.of(tokenRecord));
        when(passwordEncoder.matches("NewSecret123!", "$2a$10$oldhashedpassword")).thenReturn(false);
        when(passwordEncoder.encode("NewSecret123!")).thenReturn("$2a$10$newhashedpassword");

        resetService.resetPassword("alex@example.com", rawToken, "NewSecret123!");

        assertTrue(localUser.isEmailVerified(), "Account must be verified upon proving inbox control");
    }
}
