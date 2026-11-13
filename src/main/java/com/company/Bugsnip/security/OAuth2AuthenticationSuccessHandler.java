package com.company.Bugsnip.security;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    @Value("${app.frontend-url:http://localhost:4321}")
    private String frontendUrl;

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

    @Override
    @Transactional
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        if (response.isCommitted()) {
            log.debug("Response has already been committed. Cannot redirect.");
            return;
        }

        OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
        OAuth2User oAuth2User = oauthToken.getPrincipal();
        String registrationId = oauthToken.getAuthorizedClientRegistrationId();

        AuthProvider provider = "github".equalsIgnoreCase(registrationId)
                ? AuthProvider.GITHUB
                : AuthProvider.GOOGLE;

        String email = (String) oAuth2User.getAttributes().get("email");
        String name = (String) oAuth2User.getAttributes().get("name");
        String rawAvatarUrl = provider == AuthProvider.GITHUB
                ? asString(oAuth2User.getAttributes().get("avatar_url"))
                : asString(oAuth2User.getAttributes().get("picture"));
        final String avatarUrl = sanitizeAvatarUrl(rawAvatarUrl);

        if (name == null || name.isBlank()) {
            name = (String) oAuth2User.getAttributes().get("login");
            if (name == null || name.isBlank()) {
                name = email.split("@")[0];
            }
        }
        final String displayName = name;
        final String clippedDisplayName = clipDisplayName(displayName);

        Object idAttr = oAuth2User.getAttributes().get("id");
        String githubId = (provider == AuthProvider.GITHUB && idAttr != null) ? String.valueOf(idAttr) : null;

        // User lookup: check by stable githubId first (if GitHub), then fallback to email
        java.util.Optional<User> existingUserOpt = java.util.Optional.empty();
        if (githubId != null) {
            existingUserOpt = userRepository.findByGithubId(githubId);
        }
        if (existingUserOpt.isEmpty()) {
            existingUserOpt = userRepository.findByEmail(email);
        }

        User user = existingUserOpt
                .map(existingUser -> {
                    boolean changed = false;
                    if (githubId != null && existingUser.getGithubId() == null) {
                        existingUser.setGithubId(githubId);
                        changed = true;
                    }
                    if (!existingUser.isEmailVerified()) {
                        existingUser.setEmailVerified(true);
                        changed = true;
                    }
                    if ((existingUser.getName() == null || existingUser.getName().isBlank())
                            && (existingUser.getDisplayName() == null || existingUser.getDisplayName().isBlank())) {
                        existingUser.setName(displayName);
                        existingUser.setDisplayName(clippedDisplayName);
                        changed = true;
                    }
                    if ((existingUser.getAvatarUrl() == null || existingUser.getAvatarUrl().isBlank())
                            && avatarUrl != null) {
                        existingUser.setAvatarUrl(avatarUrl);
                        changed = true;
                    }
                    if (changed) {
                        return userRepository.save(existingUser);
                    }
                    return existingUser;
                })
                .orElseGet(() -> userRepository.save(User.builder()
                        .name(displayName)
                        .displayName(clippedDisplayName)
                        .avatarUrl(avatarUrl)
                        .email(email)
                        .passwordHash(null)
                        .provider(provider)
                        .githubId(githubId)
                        .emailVerified(true)
                        .build()));

        // Generate JWT and attach HttpOnly cookie
        String token = jwtService.generateToken(user);
        ResponseCookie cookie = jwtService.createJwtCookie(token);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        // Determine target URL safely before clearing temporary cookies
        String targetUrl = determineTargetUrl(request);

        // Clear temporary OAuth2 authorization cookies
        authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        log.info("OAuth2 login successful for email: {}. Redirecting to {}", email, targetUrl);
        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }

    private String determineTargetUrl(HttpServletRequest request) {
        String defaultUrl = UriComponentsBuilder.fromUriString(frontendUrl)
                .path("/problems")
                .build()
                .toUriString();

        return CookieUtils.getCookie(request, HttpCookieOAuth2AuthorizationRequestRepository.REDIRECT_URI_PARAM_COOKIE_NAME)
                .map(jakarta.servlet.http.Cookie::getValue)
                .filter(uri -> uri != null && !uri.isBlank())
                .map(uri -> {
                    String trimmed = uri.trim();
                    // Safe relative path (e.g. /problems, /submissions, /problems/2)
                    if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
                        return UriComponentsBuilder.fromUriString(frontendUrl)
                                .path(trimmed)
                                .build()
                                .toUriString();
                    }
                    // Full URL matching frontend origin
                    try {
                        java.net.URI clientUri = java.net.URI.create(trimmed);
                        java.net.URI authorizedUri = java.net.URI.create(frontendUrl);
                        if (authorizedUri.getHost().equalsIgnoreCase(clientUri.getHost())
                                && authorizedUri.getPort() == clientUri.getPort()) {
                            return trimmed;
                        }
                    } catch (Exception ex) {
                        log.warn("Invalid redirect_uri cookie format: {}", trimmed);
                    }
                    return defaultUrl;
                })
                .orElse(defaultUrl);
    }

    private static String asString(Object value) {
        return value instanceof String s ? s : null;
    }

    private static String sanitizeAvatarUrl(String rawUrl) {
        if (rawUrl == null) {
            return null;
        }
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty() || trimmed.length() > 500) {
            return null;
        }
        String lower = trimmed.toLowerCase(java.util.Locale.ROOT);
        if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
            return null;
        }
        return trimmed;
    }

    private static String clipDisplayName(String name) {
        if (name == null) {
            return null;
        }
        String trimmed = name.trim();
        return trimmed.length() > 50 ? trimmed.substring(0, 50) : trimmed;
    }
}
