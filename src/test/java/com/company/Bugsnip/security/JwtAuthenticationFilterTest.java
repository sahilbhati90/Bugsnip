package com.company.Bugsnip.security;

import com.company.Bugsnip.entity.AuthProvider;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private CustomUserDetailsService userDetailsService;

    @Mock
    private FilterChain filterChain;

    @InjectMocks
    private JwtAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("JWT issued before password_changed_at is rejected and user remains unauthenticated")
    void testOldJwtRejectedAfterPasswordReset() throws Exception {
        String token = "old-jwt-token";
        Long userId = 1L;

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();

        // Token issued 10 minutes ago
        Date tokenIssuedAt = new Date(System.currentTimeMillis() - 600_000);
        // Password changed 5 minutes ago (newer than token)
        LocalDateTime passwordChangedAt = LocalDateTime.now().minusMinutes(5);

        UserPrincipal principal = new UserPrincipal(
                userId,
                "Alex",
                "alex@example.com",
                "$2a$10$newpass",
                AuthProvider.LOCAL,
                passwordChangedAt,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );

        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.extractUserId(token)).thenReturn(userId);
        when(userDetailsService.loadUserById(userId)).thenReturn(principal);
        when(jwtService.extractIssuedAt(token)).thenReturn(tokenIssuedAt);

        filter.doFilter(request, response, filterChain);

        // Security context must be null / empty because old token was invalidated
        assertNull(SecurityContextHolder.getContext().getAuthentication(), "Stale token must not be authenticated");
        verify(filterChain).doFilter(request, response);
    }

    @Test
    @DisplayName("JWT issued after password_changed_at is accepted and authenticated in SecurityContext")
    void testValidJwtAcceptedAfterPasswordReset() throws Exception {
        String token = "valid-jwt-token";
        Long userId = 1L;

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();

        // Password changed 10 minutes ago
        LocalDateTime passwordChangedAt = LocalDateTime.now().minusMinutes(10);
        // Token issued 2 minutes ago (newer than password change)
        Date tokenIssuedAt = new Date(System.currentTimeMillis() - 120_000);

        UserPrincipal principal = new UserPrincipal(
                userId,
                "Alex",
                "alex@example.com",
                "$2a$10$newpass",
                AuthProvider.LOCAL,
                passwordChangedAt,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );

        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.extractUserId(token)).thenReturn(userId);
        when(userDetailsService.loadUserById(userId)).thenReturn(principal);
        when(jwtService.extractIssuedAt(token)).thenReturn(tokenIssuedAt);

        filter.doFilter(request, response, filterChain);

        assertNotNull(SecurityContextHolder.getContext().getAuthentication(), "Valid token must be authenticated");
        assertEquals("Alex", ((UserPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal()).getName());
        verify(filterChain).doFilter(request, response);
    }

    @Test
    @DisplayName("JWT issued before tokens_valid_after (logout) is rejected and user remains unauthenticated")
    void testOldJwtRejectedAfterLogout() throws Exception {
        String token = "pre-logout-jwt-token";
        Long userId = 2L;

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();

        // Token issued 10 minutes ago
        Date tokenIssuedAt = new Date(System.currentTimeMillis() - 600_000);
        // User logged out 2 minutes ago (newer than token)
        LocalDateTime tokensValidAfter = LocalDateTime.now().minusMinutes(2);

        UserPrincipal principal = new UserPrincipal(
                userId,
                "Sara",
                "sara@example.com",
                "$2a$10$hashedpass",
                AuthProvider.LOCAL,
                null,
                tokensValidAfter,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );

        when(jwtService.validateToken(token)).thenReturn(true);
        when(jwtService.extractUserId(token)).thenReturn(userId);
        when(userDetailsService.loadUserById(userId)).thenReturn(principal);
        when(jwtService.extractIssuedAt(token)).thenReturn(tokenIssuedAt);

        filter.doFilter(request, response, filterChain);

        assertNull(SecurityContextHolder.getContext().getAuthentication(), "Token issued before logout must be rejected");
        verify(filterChain).doFilter(request, response);
    }
}
