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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final int CODE_EXPIRY_MINUTES = 10;
    private static final int TOKEN_EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final String GENERIC_RESPONSE_MESSAGE =
            "If an eligible account with that email exists, a password reset code has been sent.";

    private final PasswordResetCodeRepository resetCodeRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    /**
     * Request a 6-digit password reset code.
     * Enforces anti-enumeration (constant generic response), OAuth detection, and 60-second cooldown.
     */
    @Transactional
    public MessageResponse requestPasswordReset(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);

        // Anti-enumeration: If user does not exist, perform dummy work to normalize timing
        if (userOpt.isEmpty()) {
            passwordEncoder.matches("dummyPassword", "$2a$10$abcdefghijklmnopqrstuu");
            log.info("Password reset requested for non-existent email: {}", normalizedEmail);
            return MessageResponse.builder().message(GENERIC_RESPONSE_MESSAGE).email(normalizedEmail).build();
        }

        User user = userOpt.get();

        // Eligible accounts: User must have a local password.
        // Pure OAuth accounts (Google/GitHub with null passwordHash) cannot reset passwords this way.
        if (user.getPasswordHash() == null) {
            log.info("Password reset requested for OAuth-only account: {}. Sending OAuth notice email.", normalizedEmail);
            String providerName = user.getProvider() == AuthProvider.GITHUB ? "GitHub" : "Google";
            emailService.sendOAuthAccountNotice(user.getEmail(), user.getName(), providerName);
            return MessageResponse.builder().message(GENERIC_RESPONSE_MESSAGE).email(normalizedEmail).build();
        }

        // Enforce 60-second cooldown based on last_sent_at
        Optional<PasswordResetCode> existingCodeOpt = resetCodeRepository.findByUser(user);
        if (existingCodeOpt.isPresent()) {
            PasswordResetCode existingCode = existingCodeOpt.get();
            LocalDateTime lastSentAt = existingCode.getLastSentAt();
            if (lastSentAt != null && lastSentAt.isAfter(LocalDateTime.now().minusSeconds(RESEND_COOLDOWN_SECONDS))) {
                long secondsPassed = Duration.between(lastSentAt, LocalDateTime.now()).getSeconds();
                int secondsRemaining = (int) Math.max(1, RESEND_COOLDOWN_SECONDS - secondsPassed);
                throw new PasswordResetException(
                        "Please wait " + secondsRemaining + " seconds before requesting a new code.",
                        HttpStatus.TOO_MANY_REQUESTS,
                        "RESEND_COOLDOWN",
                        secondsRemaining
                );
            }
        }

        // Generate zero-padded 6-digit code using SecureRandom
        int codeNumber = secureRandom.nextInt(1_000_000);
        String code = String.format("%06d", codeNumber);

        // Hash code using BCrypt before storing
        String codeHash = passwordEncoder.encode(code);

        PasswordResetCode resetCode;
        if (existingCodeOpt.isPresent()) {
            resetCode = existingCodeOpt.get();
            resetCode.setCodeHash(codeHash);
            resetCode.setExpiresAt(LocalDateTime.now().plusMinutes(CODE_EXPIRY_MINUTES));
            resetCode.setAttempts(0);
            resetCode.setLastSentAt(LocalDateTime.now());
        } else {
            resetCode = PasswordResetCode.builder()
                    .user(user)
                    .codeHash(codeHash)
                    .expiresAt(LocalDateTime.now().plusMinutes(CODE_EXPIRY_MINUTES))
                    .attempts(0)
                    .lastSentAt(LocalDateTime.now())
                    .build();
        }

        resetCodeRepository.save(resetCode);

        // Dispatch email asynchronously
        emailService.sendPasswordResetCode(user.getEmail(), user.getName(), code);
        log.info("Password reset code generated and dispatched for user ID: {}", user.getId());

        return MessageResponse.builder().message(GENERIC_RESPONSE_MESSAGE).email(normalizedEmail).build();
    }

    /**
     * Verifies the 6-digit password reset code.
     * On success, deletes the code and issues a single-use URL-safe 32-byte reset token.
     */
    @Transactional(noRollbackFor = PasswordResetException.class)
    public VerifyResetCodeResponse verifyResetCode(String email, String rawCode) {
        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new PasswordResetException(
                        "Invalid verification code.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE"
                ));

        PasswordResetCode codeRecord = resetCodeRepository.findByUser(user)
                .orElseThrow(() -> new PasswordResetException(
                        "No reset code found. Please request a new code.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE"
                ));

        // Max attempts exceeded
        if (codeRecord.getAttempts() >= MAX_ATTEMPTS) {
            resetCodeRepository.delete(codeRecord);
            throw new PasswordResetException(
                    "Maximum verification attempts exceeded. Please request a new code.",
                    HttpStatus.BAD_REQUEST,
                    "TOO_MANY_ATTEMPTS"
            );
        }

        // Expired check
        if (codeRecord.getExpiresAt().isBefore(LocalDateTime.now())) {
            resetCodeRepository.delete(codeRecord);
            throw new PasswordResetException(
                    "Verification code has expired. Please request a new code.",
                    HttpStatus.BAD_REQUEST,
                    "CODE_EXPIRED"
            );
        }

        // Check hash match
        if (!passwordEncoder.matches(rawCode, codeRecord.getCodeHash())) {
            int updatedAttempts = codeRecord.getAttempts() + 1;
            codeRecord.setAttempts(updatedAttempts);

            if (updatedAttempts >= MAX_ATTEMPTS) {
                resetCodeRepository.delete(codeRecord);
                log.warn("Max reset code attempts reached for user ID: {}. Code invalidated.", user.getId());
                throw new PasswordResetException(
                        "Invalid verification code. Maximum attempts exceeded. Please request a new code.",
                        HttpStatus.BAD_REQUEST,
                        "TOO_MANY_ATTEMPTS"
                );
            } else {
                resetCodeRepository.save(codeRecord);
                int remainingAttempts = MAX_ATTEMPTS - updatedAttempts;
                throw new PasswordResetException(
                        "Invalid verification code. " + remainingAttempts + " attempt(s) remaining.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE"
                );
            }
        }

        // Code is valid: delete code record
        resetCodeRepository.delete(codeRecord);

        // Generate 32-byte cryptographically secure URL-safe token
        byte[] tokenBytes = new byte[32];
        secureRandom.nextBytes(tokenBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
        String tokenHash = hashToken(rawToken);

        // Clean up previous tokens for user and save new token
        resetTokenRepository.deleteByUser(user);

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusMinutes(TOKEN_EXPIRY_MINUTES))
                .used(false)
                .build();
        resetTokenRepository.save(resetToken);

        log.info("Reset code successfully verified. Single-use reset token issued for user ID: {}", user.getId());

        return VerifyResetCodeResponse.builder()
                .message("Verification code accepted.")
                .resetToken(rawToken)
                .build();
    }

    /**
     * Resets the user's password using the single-use reset token.
     * Validates token, rejects same password, updates hash, records passwordChangedAt,
     * invalidates token, and sends confirmation email.
     */
    @Transactional
    public MessageResponse resetPassword(String email, String rawToken, String newPassword) {
        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new PasswordResetException(
                        "Invalid or expired reset token.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_OR_EXPIRED_TOKEN"
                ));

        String tokenHash = hashToken(rawToken);

        PasswordResetToken resetToken = resetTokenRepository.findByUserAndTokenHash(user, tokenHash)
                .orElseThrow(() -> new PasswordResetException(
                        "Invalid or expired reset token.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_OR_EXPIRED_TOKEN"
                ));

        if (resetToken.isUsed() || resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new PasswordResetException(
                    "Invalid or expired reset token.",
                    HttpStatus.BAD_REQUEST,
                    "INVALID_OR_EXPIRED_TOKEN"
            );
        }

        // Prevent setting the same password as current
        if (user.getPasswordHash() != null && passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new PasswordResetException(
                    "New password cannot be the same as your current password.",
                    HttpStatus.BAD_REQUEST,
                    "SAME_PASSWORD"
            );
        }

        // Invalidate token
        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);

        // Invalidate any remaining codes for user
        resetCodeRepository.deleteByUser(user);

        // Update password and record passwordChangedAt & tokensValidAfter (invalidates pre-existing JWTs)
        LocalDateTime now = LocalDateTime.now();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setPasswordChangedAt(now);
        user.setTokensValidAfter(now);

        // Proving control of inbox via password reset code also verifies unverified accounts
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
        }

        userRepository.save(user);

        // Dispatch security notification email asynchronously
        emailService.sendPasswordChangedNotice(user.getEmail(), user.getName());
        log.info("Password successfully reset for user ID: {}. Existing sessions invalidated.", user.getId());

        return MessageResponse.builder()
                .message("Password has been successfully reset. Please log in with your new password.")
                .email(normalizedEmail)
                .build();
    }

    /**
     * Compute SHA-256 hash of high-entropy token for safe database indexing and storage.
     */
    public static String hashToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encodedHash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encodedHash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
