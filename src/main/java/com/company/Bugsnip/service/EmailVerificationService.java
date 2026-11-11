package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.response.MessageResponse;
import com.company.Bugsnip.entity.EmailVerificationCode;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.VerificationCodeException;
import com.company.Bugsnip.repository.EmailVerificationCodeRepository;
import com.company.Bugsnip.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailVerificationService {

    private static final int EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final EmailVerificationCodeRepository verificationCodeRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    /**
     * Generates a 6-digit secure code, invalidates previous codes for the user,
     * stores the hashed code, and dispatches the verification email asynchronously.
     */
    @Transactional
    public void generateAndSendCode(User user) {
        // Generate 6-digit zero-padded code using SecureRandom
        int codeNumber = secureRandom.nextInt(1_000_000);
        String code = String.format("%06d", codeNumber);

        // Store only the hash (BCrypt) of the code
        String codeHash = passwordEncoder.encode(code);

        // Generating a new code replaces the old one for the user
        Optional<EmailVerificationCode> existingOpt = verificationCodeRepository.findByUser(user);
        EmailVerificationCode verificationCode;
        if (existingOpt.isPresent()) {
            verificationCode = existingOpt.get();
            verificationCode.setCodeHash(codeHash);
            verificationCode.setExpiresAt(LocalDateTime.now().plusMinutes(EXPIRY_MINUTES));
            verificationCode.setAttempts(0);
            verificationCode.setLastSentAt(LocalDateTime.now());
        } else {
            verificationCode = EmailVerificationCode.builder()
                    .user(user)
                    .codeHash(codeHash)
                    .expiresAt(LocalDateTime.now().plusMinutes(EXPIRY_MINUTES))
                    .attempts(0)
                    .lastSentAt(LocalDateTime.now())
                    .build();
        }

        verificationCodeRepository.save(verificationCode);

        // Send email asynchronously - code is passed only to email template and NEVER logged
        emailService.sendVerificationCode(user.getEmail(), code);
        log.info("New verification code generated and email dispatched for user ID: {}", user.getId());
    }

    /**
     * Validates the verification code for the given email.
     * Enforces expiration, max attempts, and hash match.
     */
    @Transactional(noRollbackFor = VerificationCodeException.class)
    public MessageResponse verifyEmail(String email, String rawCode) {
        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new VerificationCodeException(
                        "Invalid verification request. User not found.",
                        HttpStatus.BAD_REQUEST,
                        "USER_NOT_FOUND"
                ));

        if (user.isEmailVerified()) {
            return MessageResponse.builder()
                    .message("Email is already verified.")
                    .email(normalizedEmail)
                    .verified(true)
                    .build();
        }

        EmailVerificationCode codeRecord = verificationCodeRepository.findByUser(user)
                .orElseThrow(() -> new VerificationCodeException(
                        "No verification code found. Please request a new code.",
                        HttpStatus.BAD_REQUEST,
                        "CODE_NOT_FOUND"
                ));

        // Check if code has already exceeded maximum attempts
        if (codeRecord.getAttempts() >= MAX_ATTEMPTS) {
            verificationCodeRepository.delete(codeRecord);
            throw new VerificationCodeException(
                    "Maximum verification attempts exceeded. Please request a new verification code.",
                    HttpStatus.BAD_REQUEST,
                    "TOO_MANY_ATTEMPTS"
            );
        }

        // Check if code has expired
        if (codeRecord.getExpiresAt().isBefore(LocalDateTime.now())) {
            verificationCodeRepository.delete(codeRecord);
            throw new VerificationCodeException(
                    "Verification code has expired. Please request a new code.",
                    HttpStatus.BAD_REQUEST,
                    "CODE_EXPIRED"
            );
        }

        // Verify hash match
        if (!passwordEncoder.matches(rawCode, codeRecord.getCodeHash())) {
            int updatedAttempts = codeRecord.getAttempts() + 1;
            codeRecord.setAttempts(updatedAttempts);

            if (updatedAttempts >= MAX_ATTEMPTS) {
                verificationCodeRepository.delete(codeRecord);
                log.warn("Max verification attempts reached for user ID: {}. Code invalidated.", user.getId());
                throw new VerificationCodeException(
                        "Invalid verification code. Maximum attempts exceeded. Please request a new code.",
                        HttpStatus.BAD_REQUEST,
                        "TOO_MANY_ATTEMPTS"
                );
            } else {
                verificationCodeRepository.save(codeRecord);
                int remainingAttempts = MAX_ATTEMPTS - updatedAttempts;
                throw new VerificationCodeException(
                        "Invalid verification code. " + remainingAttempts + " attempt(s) remaining.",
                        HttpStatus.BAD_REQUEST,
                        "INVALID_CODE"
                );
            }
        }

        // Code is valid: Mark user verified
        user.setEmailVerified(true);
        userRepository.save(user);

        // Delete the code row after successful verification
        verificationCodeRepository.delete(codeRecord);
        log.info("Email successfully verified for user ID: {}", user.getId());

        return MessageResponse.builder()
                .message("Email verified successfully.")
                .email(normalizedEmail)
                .verified(true)
                .build();
    }

    /**
     * Resends a verification code.
     * Enforces a 60-second cooldown between resends based on last_sent_at.
     * Returns a generic response whether or not the email exists to prevent user enumeration.
     */
    @Transactional
    public MessageResponse resendCode(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);

        // User enumeration prevention: Return generic success if user does not exist
        if (userOpt.isEmpty()) {
            log.info("Resend verification requested for non-existent email: {}", normalizedEmail);
            return MessageResponse.builder()
                    .message("If an account with that email exists, a verification code has been sent.")
                    .email(normalizedEmail)
                    .build();
        }

        User user = userOpt.get();

        // If user is already verified, do nothing and return same generic response
        if (user.isEmailVerified()) {
            return MessageResponse.builder()
                    .message("If an account with that email exists, a verification code has been sent.")
                    .email(normalizedEmail)
                    .verified(true)
                    .build();
        }

        // Cooldown check (60 seconds based on last_sent_at)
        Optional<EmailVerificationCode> existingCodeOpt = verificationCodeRepository.findByUser(user);
        if (existingCodeOpt.isPresent()) {
            EmailVerificationCode existingCode = existingCodeOpt.get();
            LocalDateTime lastSentAt = existingCode.getLastSentAt();
            if (lastSentAt != null && lastSentAt.isAfter(LocalDateTime.now().minusSeconds(RESEND_COOLDOWN_SECONDS))) {
                long secondsPassed = Duration.between(lastSentAt, LocalDateTime.now()).getSeconds();
                int secondsRemaining = (int) Math.max(1, RESEND_COOLDOWN_SECONDS - secondsPassed);
                throw new VerificationCodeException(
                        "Please wait " + secondsRemaining + " seconds before requesting a new code.",
                        HttpStatus.TOO_MANY_REQUESTS,
                        "RESEND_COOLDOWN",
                        secondsRemaining
                );
            }
        }

        // Invalidate old code and generate a fresh one
        generateAndSendCode(user);

        return MessageResponse.builder()
                .message("Verification code sent successfully.")
                .email(normalizedEmail)
                .build();
    }
}
