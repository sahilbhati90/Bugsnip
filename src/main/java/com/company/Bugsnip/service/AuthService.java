package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.request.LoginRequest;
import com.company.Bugsnip.dto.request.SignupRequest;
import com.company.Bugsnip.dto.response.MessageResponse;
import com.company.Bugsnip.dto.response.UserResponse;
import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.EmailAlreadyExistsException;
import com.company.Bugsnip.exception.EmailNotVerifiedException;
import com.company.Bugsnip.exception.InvalidCredentialsException;
import com.company.Bugsnip.repository.UserRepository;
import com.company.Bugsnip.security.JwtService;
import com.company.Bugsnip.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailVerificationService emailVerificationService;

    @Transactional
    public MessageResponse signup(SignupRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyExistsException("Email is already in use: " + normalizedEmail);
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .provider(AuthProvider.LOCAL)
                .emailVerified(false)
                .build();

        User savedUser = userRepository.save(user);

        // Generate and dispatch verification code asynchronously
        emailVerificationService.generateAndSendCode(savedUser);

        log.info("User registered successfully with ID: {}. Email verification code sent.", savedUser.getId());
        return MessageResponse.builder()
                .message("Registration successful. A 6-digit verification code has been sent to your email.")
                .email(savedUser.getEmail())
                .verified(false)
                .build();
    }

    @Transactional(readOnly = true)
    public UserResponse login(LoginRequest request, HttpServletResponse response) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (user.getPasswordHash() == null) {
            throw new InvalidCredentialsException(
                    "This account was registered using " + user.getProvider() + ". Please sign in with " + user.getProvider() + "."
            );
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        // Unverified users cannot log in (return 403 with EMAIL_NOT_VERIFIED)
        if (!user.isEmailVerified()) {
            log.warn("Login attempt blocked for unverified user ID: {}", user.getId());
            throw new EmailNotVerifiedException("Your email address has not been verified. Please verify your email before logging in.");
        }

        // Generate JWT token and attach HttpOnly cookie
        String token = jwtService.generateToken(user);
        ResponseCookie cookie = jwtService.createJwtCookie(token);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        log.info("User logged in successfully with ID: {}", user.getId());
        return UserResponse.fromEntity(user);
    }

    @Transactional
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        // 1. Identify user from SecurityContext or request JWT
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Long userId = null;

        if (auth != null && auth.getPrincipal() instanceof UserPrincipal userPrincipal) {
            userId = userPrincipal.getId();
        } else if (request != null) {
            String token = jwtService.extractTokenFromCookie(request);
            if (token == null) {
                String bearer = request.getHeader("Authorization");
                if (bearer != null && bearer.startsWith("Bearer ")) {
                    token = bearer.substring(7);
                }
            }
            if (token != null && jwtService.validateToken(token)) {
                try {
                    userId = jwtService.extractUserId(token);
                } catch (Exception ignored) {
                }
            }
        }

        // 2. Invalidate all pre-existing JWTs for this user server-side
        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                user.setTokensValidAfter(LocalDateTime.now());
                userRepository.save(user);
                log.info("Server-side session invalidated for user ID: {}", user.getId());
            });
        }

        // 3. Clear JWT cookie with exact matching attributes (Max-Age=0)
        ResponseCookie cookie = jwtService.cleanJwtCookie();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        // 4. Invalidate server session (JSESSIONID) if one exists
        if (request != null) {
            HttpSession session = request.getSession(false);
            if (session != null) {
                session.invalidate();
            }
        }

        // 5. Explicitly clear JSESSIONID cookie
        ResponseCookie sessionCookie = ResponseCookie.from("JSESSIONID", "")
                .path("/")
                .maxAge(0)
                .httpOnly(true)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, sessionCookie.toString());

        // 6. Enforce Cache-Control: no-store
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, max-age=0, must-revalidate");
        response.setHeader(HttpHeaders.PRAGMA, "no-cache");

        // 7. Clear Spring Security context
        SecurityContextHolder.clearContext();
        log.info("User logout completed successfully.");
    }

    public void logout(HttpServletResponse response) {
        logout(null, response);
    }
}
