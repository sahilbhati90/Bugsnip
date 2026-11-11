package com.company.Bugsnip.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2AuthenticationFailureHandler extends SimpleUrlAuthenticationFailureHandler {

    @Value("${app.frontend-url:http://localhost:4321}")
    private String frontendUrl;

    private final HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException, ServletException {
        log.error("OAuth2 authentication failure: {}", exception.getMessage(), exception);

        authorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        String message = exception.getMessage() != null ? exception.getMessage().toLowerCase() : "";
        String paramError = request.getParameter("error");
        if (paramError != null) {
            paramError = paramError.toLowerCase();
        }

        String errorCode = "oauth";
        if (message.contains("no_verified_email")) {
            errorCode = "no_verified_email";
        } else if (message.contains("access_denied") || message.contains("user_cancelled") || message.contains("consent_required")
                || "access_denied".equals(paramError)) {
            errorCode = "access_denied";
        } else if (message.contains("invalid_state") || message.contains("state_mismatch") || message.contains("csrf")) {
            errorCode = "invalid_state";
        }

        String targetUrl = UriComponentsBuilder.fromUriString(frontendUrl)
                .path("/login")
                .queryParam("error", errorCode)
                .build()
                .toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
