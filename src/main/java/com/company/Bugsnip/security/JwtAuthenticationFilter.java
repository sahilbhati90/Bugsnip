package com.company.Bugsnip.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            String jwt = extractJwt(request);

            if (StringUtils.hasText(jwt) && jwtService.validateToken(jwt)) {
                Long userId = jwtService.extractUserId(jwt);
                UserDetails userDetails = userDetailsService.loadUserById(userId);

                // Reject JWT if issued before user's logout or password change (server-side session invalidation)
                if (userDetails instanceof UserPrincipal userPrincipal) {
                    java.time.LocalDateTime invalidBefore = userPrincipal.getTokensValidAfter();
                    if (invalidBefore == null) {
                        invalidBefore = userPrincipal.getPasswordChangedAt();
                    } else if (userPrincipal.getPasswordChangedAt() != null && userPrincipal.getPasswordChangedAt().isAfter(invalidBefore)) {
                        invalidBefore = userPrincipal.getPasswordChangedAt();
                    }

                    if (invalidBefore != null) {
                        java.util.Date issuedAt = jwtService.extractIssuedAt(jwt);
                        java.time.Instant invalidInstant = invalidBefore
                                .atZone(java.time.ZoneId.systemDefault())
                                .toInstant();
                        // If token was issued before invalidation timestamp, reject it
                        if (issuedAt != null && issuedAt.toInstant().isBefore(invalidInstant.minusSeconds(1))) {
                            log.warn("Rejected invalidated JWT for user ID: {}. Token issued at {} is before cutoff {}",
                                    userId, issuedAt, invalidInstant);
                            filterChain.doFilter(request, response);
                            return;
                        }
                    }
                }

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        userDetails,
                        null,
                        userDetails.getAuthorities()
                );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
        }

        filterChain.doFilter(request, response);
    }

    private String extractJwt(HttpServletRequest request) {
        // Priority 1: HttpOnly Cookie
        String tokenFromCookie = jwtService.extractTokenFromCookie(request);
        if (StringUtils.hasText(tokenFromCookie)) {
            return tokenFromCookie;
        }

        // Priority 2: Authorization Header (Bearer token for CLI / API clients)
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }

        return null;
    }
}
