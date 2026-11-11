package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.response.MessageResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.EmailVerificationCode;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.VerificationCodeException;
import com.company.Bugsnip.repository.EmailVerificationCodeRepository;
import com.company.Bugsnip.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailVerificationServiceTest {

    @Mock
    private EmailVerificationCodeRepository verificationCodeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private EmailVerificationService emailVerificationService;

    private User testUser;
    private EmailVerificationCode validCodeRecord;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .name("Alex Bugsnip")
                .email("alex@example.com")
                .passwordHash("hashedPassword")
                .provider(AuthProvider.LOCAL)
                .emailVerified(false)
                .build();

        validCodeRecord = EmailVerificationCode.builder()
                .id(100L)
                .user(testUser)
                .codeHash("hashedCode123")
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .attempts(0)
                .lastSentAt(LocalDateTime.now().minusSeconds(10))
                .createdAt(LocalDateTime.now().minusSeconds(10))
                .build();
    }

    @Test
    @DisplayName("1. Valid code: successfully marks user verified and deletes code record")
    void testVerifyEmail_ValidCode_Success() {
        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));
        when(passwordEncoder.matches("123456", "hashedCode123")).thenReturn(true);

        MessageResponse response = emailVerificationService.verifyEmail("alex@example.com", "123456");

        assertThat(response.getVerified()).isTrue();
        assertThat(testUser.isEmailVerified()).isTrue();
        verify(userRepository).save(testUser);
        verify(verificationCodeRepository).delete(validCodeRecord);
    }

    @Test
    @DisplayName("2. Wrong code: increments attempts and returns INVALID_CODE without verifying user")
    void testVerifyEmail_WrongCode_IncrementsAttempts() {
        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));
        when(passwordEncoder.matches("999999", "hashedCode123")).thenReturn(false);

        assertThatThrownBy(() -> emailVerificationService.verifyEmail("alex@example.com", "999999"))
                .isInstanceOf(VerificationCodeException.class)
                .hasMessageContaining("4 attempt(s) remaining")
                .satisfies(e -> {
                    VerificationCodeException vce = (VerificationCodeException) e;
                    assertThat(vce.getErrorCode()).isEqualTo("INVALID_CODE");
                    assertThat(vce.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                });

        assertThat(validCodeRecord.getAttempts()).isEqualTo(1);
        verify(verificationCodeRepository).save(validCodeRecord);
        verify(userRepository, never()).save(testUser);
        assertThat(testUser.isEmailVerified()).isFalse();
    }

    @Test
    @DisplayName("3. Expired code: deletes record and throws CODE_EXPIRED exception")
    void testVerifyEmail_ExpiredCode_ThrowsException() {
        validCodeRecord.setExpiresAt(LocalDateTime.now().minusMinutes(1)); // Expired 1 min ago

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));

        assertThatThrownBy(() -> emailVerificationService.verifyEmail("alex@example.com", "123456"))
                .isInstanceOf(VerificationCodeException.class)
                .hasMessageContaining("expired")
                .satisfies(e -> {
                    VerificationCodeException vce = (VerificationCodeException) e;
                    assertThat(vce.getErrorCode()).isEqualTo("CODE_EXPIRED");
                    assertThat(vce.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                });

        verify(verificationCodeRepository).delete(validCodeRecord);
        verify(userRepository, never()).save(testUser);
    }

    @Test
    @DisplayName("4. Max attempts exceeded: invalidates code and throws TOO_MANY_ATTEMPTS exception")
    void testVerifyEmail_MaxAttemptsReached_InvalidatesCode() {
        validCodeRecord.setAttempts(4); // 4 previous failed attempts, this next fail makes 5

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));
        when(passwordEncoder.matches("000000", "hashedCode123")).thenReturn(false);

        assertThatThrownBy(() -> emailVerificationService.verifyEmail("alex@example.com", "000000"))
                .isInstanceOf(VerificationCodeException.class)
                .hasMessageContaining("Maximum attempts exceeded")
                .satisfies(e -> {
                    VerificationCodeException vce = (VerificationCodeException) e;
                    assertThat(vce.getErrorCode()).isEqualTo("TOO_MANY_ATTEMPTS");
                    assertThat(vce.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                });

        assertThat(validCodeRecord.getAttempts()).isEqualTo(5);
        verify(verificationCodeRepository).delete(validCodeRecord);
        verify(userRepository, never()).save(testUser);
    }

    @Test
    @DisplayName("5. Resend cooldown: throws HTTP 429 with seconds remaining when requested within 60s")
    void testResendCode_CooldownActive_Throws429WithSecondsRemaining() {
        // Sent 20 seconds ago, 40s remaining
        validCodeRecord.setLastSentAt(LocalDateTime.now().minusSeconds(20));

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));

        assertThatThrownBy(() -> emailVerificationService.resendCode("alex@example.com"))
                .isInstanceOf(VerificationCodeException.class)
                .hasMessageContaining("seconds before requesting a new code")
                .satisfies(e -> {
                    VerificationCodeException vce = (VerificationCodeException) e;
                    assertThat(vce.getStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                    assertThat(vce.getErrorCode()).isEqualTo("RESEND_COOLDOWN");
                    assertThat(vce.getSecondsRemaining()).isNotNull();
                    assertThat(vce.getSecondsRemaining()).isLessThanOrEqualTo(40);
                });

        verify(emailService, never()).sendVerificationCode(anyString(), anyString());
    }

    @Test
    @DisplayName("6. Resend replaces old code: when cooldown has passed, updates existing code record")
    void testResendCode_CooldownPassed_ReplacesOldCode() {
        // Sent 75 seconds ago (cooldown passed)
        validCodeRecord.setLastSentAt(LocalDateTime.now().minusSeconds(75));

        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));
        when(verificationCodeRepository.findByUser(testUser)).thenReturn(Optional.of(validCodeRecord));
        when(passwordEncoder.encode(anyString())).thenReturn("newHashedCode456");

        MessageResponse response = emailVerificationService.resendCode("alex@example.com");

        assertThat(response.getMessage()).contains("Verification code sent successfully");
        verify(verificationCodeRepository).save(validCodeRecord);
        assertThat(validCodeRecord.getCodeHash()).isEqualTo("newHashedCode456");
        assertThat(validCodeRecord.getAttempts()).isEqualTo(0);
        verify(emailService).sendVerificationCode(eq("alex@example.com"), anyString());
    }

    @Test
    @DisplayName("7. Already-verified user: resend does not dispatch code and returns generic response")
    void testResendCode_AlreadyVerifiedUser_DoesNotDispatchEmail() {
        testUser.setEmailVerified(true);
        when(userRepository.findByEmail("alex@example.com")).thenReturn(Optional.of(testUser));

        MessageResponse response = emailVerificationService.resendCode("alex@example.com");

        assertThat(response.getMessage()).contains("If an account with that email exists");
        assertThat(response.getVerified()).isTrue();
        verify(emailService, never()).sendVerificationCode(anyString(), anyString());
        verify(verificationCodeRepository, never()).save(any(EmailVerificationCode.class));
    }
}
