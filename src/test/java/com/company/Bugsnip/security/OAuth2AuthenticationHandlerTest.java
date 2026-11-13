package com.company.Bugsnip.security;

import com.company.Bugsnip.entity.AuthProvider;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.OAuth2AuthenticationProcessingException;
import com.company.Bugsnip.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseCookie;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OAuth2AuthenticationHandlerTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private HttpCookieOAuth2AuthorizationRequestRepository authorizationRequestRepository;

    @InjectMocks
    private OAuth2AuthenticationSuccessHandler successHandler;

    @InjectMocks
    private OAuth2AuthenticationFailureHandler failureHandler;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(successHandler, "frontendUrl", "http://localhost:4321");
        ReflectionTestUtils.setField(failureHandler, "frontendUrl", "http://localhost:4321");
    }

    private OAuth2AuthenticationToken createOAuthToken(String email, String name, String registrationId) {
        Map<String, Object> attributes = Map.of(
                "email", email,
                "name", name,
                "sub", "google-sub-12345"
        );
        OAuth2User principal = new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                attributes,
                "email"
        );
        return new OAuth2AuthenticationToken(principal, principal.getAuthorities(), registrationId);
    }

    private OAuth2AuthenticationToken createGitHubOAuthToken(String email, String name, Long githubId, String login) {
        Map<String, Object> attributes = new HashMap<>();
        attributes.put("email", email);
        if (name != null) attributes.put("name", name);
        if (login != null) attributes.put("login", login);
        if (githubId != null) attributes.put("id", githubId);

        OAuth2User principal = new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                attributes,
                "id"
        );
        return new OAuth2AuthenticationToken(principal, principal.getAuthorities(), "github");
    }

    @Test
    @DisplayName("New Google user is created with emailVerified = true, provider = GOOGLE, and redirected to /problems")
    void testNewGoogleUserSuccess() throws Exception {
        String email = "newgoogleuser@example.com";
        String name = "Google Tester";
        OAuth2AuthenticationToken token = createOAuthToken(email, name, "google");

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByEmail(email)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(100L);
            return u;
        });

        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertEquals(email, savedUser.getEmail());
        assertEquals(name, savedUser.getName());
        assertTrue(savedUser.isEmailVerified());
        assertEquals(AuthProvider.GOOGLE, savedUser.getProvider());
        assertNull(savedUser.getPasswordHash());

        assertTrue(response.getRedirectedUrl().startsWith("http://localhost:4321/problems"));
        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
    }

    @Test
    @DisplayName("New GitHub user is created with emailVerified = true, provider = GITHUB, githubId, and redirected to /problems")
    void testNewGitHubUserSuccess() throws Exception {
        String email = "octocat@github.com";
        String name = "The Octocat";
        Long githubId = 583231L;
        OAuth2AuthenticationToken token = createGitHubOAuthToken(email, name, githubId, "octocat");

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByGithubId(String.valueOf(githubId))).thenReturn(Optional.empty());
        when(userRepository.findByEmail(email)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(101L);
            return u;
        });

        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertEquals(email, savedUser.getEmail());
        assertEquals(name, savedUser.getName());
        assertEquals(String.valueOf(githubId), savedUser.getGithubId());
        assertTrue(savedUser.isEmailVerified());
        assertEquals(AuthProvider.GITHUB, savedUser.getProvider());
        assertNull(savedUser.getPasswordHash());

        assertTrue(response.getRedirectedUrl().startsWith("http://localhost:4321/problems"));
        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
    }

    @Test
    @DisplayName("Option 1 account linking: existing local user with emailVerified=false is automatically verified, preserving password")
    void testAccountLinkingExistingLocalUser() throws Exception {
        String email = "existinglocal@example.com";
        String googleName = "Google Name";
        OAuth2AuthenticationToken token = createOAuthToken(email, googleName, "google");

        User existingUser = User.builder()
                .id(50L)
                .email(email)
                .name("Old Name")
                .passwordHash("$2a$10$hashedpassword")
                .provider(AuthProvider.LOCAL)
                .emailVerified(false)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(existingUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertTrue(savedUser.isEmailVerified(), "Existing user should now be verified");
        assertEquals("$2a$10$hashedpassword", savedUser.getPasswordHash(), "Local password must be preserved");
        assertEquals(AuthProvider.LOCAL, savedUser.getProvider(), "Original provider should be preserved");
        assertEquals("Old Name", savedUser.getName(), "Existing non-blank name is retained");
    }

    @Test
    @DisplayName("Option 1 account linking for GitHub: links githubId to existing account and marks verified")
    void testAccountLinkingExistingUserWithGitHub() throws Exception {
        String email = "existinglocal@example.com";
        Long githubId = 123456L;
        OAuth2AuthenticationToken token = createGitHubOAuthToken(email, "GitHub Name", githubId, "gituser");

        User existingUser = User.builder()
                .id(50L)
                .email(email)
                .name("Local Name")
                .passwordHash("$2a$10$hashedpassword")
                .provider(AuthProvider.LOCAL)
                .emailVerified(false)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByGithubId(String.valueOf(githubId))).thenReturn(Optional.empty());
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(existingUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertEquals(String.valueOf(githubId), savedUser.getGithubId(), "GitHub ID must be linked");
        assertTrue(savedUser.isEmailVerified(), "Existing user should now be verified");
        assertEquals("$2a$10$hashedpassword", savedUser.getPasswordHash(), "Local password must be preserved");
        assertEquals(AuthProvider.LOCAL, savedUser.getProvider(), "Original provider preserved");
    }

    @Test
    @DisplayName("Existing user found by GitHub ID directly logs in even if email differs")
    void testExistingUserFoundByGithubId() throws Exception {
        String email = "newemail@example.com";
        Long githubId = 999888L;
        OAuth2AuthenticationToken token = createGitHubOAuthToken(email, "GitHub Name", githubId, "gituser");

        User existingUser = User.builder()
                .id(75L)
                .email("originalemail@example.com")
                .githubId(String.valueOf(githubId))
                .name("GitHub Name")
                .provider(AuthProvider.GITHUB)
                .emailVerified(true)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByGithubId(String.valueOf(githubId))).thenReturn(Optional.of(existingUser));
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        verify(userRepository, never()).findByEmail(anyString());
        assertTrue(response.getRedirectedUrl().startsWith("http://localhost:4321/problems"));
    }

    @Test
    @DisplayName("Redirect URL sanitation: safe relative redirect_uri from cookie is respected")
    void testSafeRelativeRedirectUri() throws Exception {
        String email = "user@example.com";
        OAuth2AuthenticationToken token = createOAuthToken(email, "User", "google");

        User existingUser = User.builder()
                .id(1L)
                .email(email)
                .name("User")
                .emailVerified(true)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie(HttpCookieOAuth2AuthorizationRequestRepository.REDIRECT_URI_PARAM_COOKIE_NAME, "/problems/two-sum"));
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(existingUser));
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        assertEquals("http://localhost:4321/problems/two-sum", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("Redirect URL sanitation: external untrusted redirect_uri is blocked and falls back to /problems")
    void testOpenRedirectBlocked() throws Exception {
        String email = "user@example.com";
        OAuth2AuthenticationToken token = createOAuthToken(email, "User", "google");

        User existingUser = User.builder()
                .id(1L)
                .email(email)
                .name("User")
                .emailVerified(true)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie(HttpCookieOAuth2AuthorizationRequestRepository.REDIRECT_URI_PARAM_COOKIE_NAME, "https://attacker.com/malicious"));
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(existingUser));
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        assertEquals("http://localhost:4321/problems", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("OAuth failure handler redirects to frontend /login with ?error=access_denied for user cancellation")
    void testOAuthFailureHandlerAccessDenied() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        BadCredentialsException exception = new BadCredentialsException("access_denied: User denied consent");

        failureHandler.onAuthenticationFailure(request, response, exception);

        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
        assertEquals("http://localhost:4321/login?error=access_denied", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("OAuth failure handler redirects with ?error=no_verified_email when GitHub account lacks verified email")
    void testOAuthFailureHandlerNoVerifiedEmail() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        OAuth2AuthenticationProcessingException exception = new OAuth2AuthenticationProcessingException("no_verified_email");

        failureHandler.onAuthenticationFailure(request, response, exception);

        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
        assertEquals("http://localhost:4321/login?error=no_verified_email", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("OAuth failure handler redirects with ?error=invalid_state when CSRF state validation fails")
    void testOAuthFailureHandlerInvalidState() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        BadCredentialsException exception = new BadCredentialsException("invalid_state parameter mismatch");

        failureHandler.onAuthenticationFailure(request, response, exception);

        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
        assertEquals("http://localhost:4321/login?error=invalid_state", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("OAuth failure handler redirects to frontend /login with ?error=oauth for general error")
    void testOAuthFailureHandlerGeneralError() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        BadCredentialsException exception = new BadCredentialsException("invalid_token_response");

        failureHandler.onAuthenticationFailure(request, response, exception);

        verify(authorizationRequestRepository).removeAuthorizationRequestCookies(request, response);
        assertEquals("http://localhost:4321/login?error=oauth", response.getRedirectedUrl());
    }

    @Test
    @DisplayName("New OAuth login populates displayName and avatarUrl without overwriting edited profile on repeat login")
    void testOAuthDoesNotOverwriteUserEditedProfileFields() throws Exception {
        String email = "editeduser@example.com";
        Map<String, Object> googleAttributes = Map.of(
                "email", email,
                "name", "Google Display",
                "picture", "https://lh3.googleusercontent.com/new-photo.jpg",
                "sub", "google-sub-999"
        );
        OAuth2User googlePrincipal = new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                googleAttributes,
                "email"
        );
        OAuth2AuthenticationToken token = new OAuth2AuthenticationToken(
                googlePrincipal,
                googlePrincipal.getAuthorities(),
                "google"
        );

        User editedUser = User.builder()
                .id(88L)
                .email(email)
                .name("Edited Custom Name")
                .displayName("Edited Custom Name")
                .avatarUrl("https://existing.example.com/custom.png")
                .provider(AuthProvider.GOOGLE)
                .emailVerified(true)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(editedUser));
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        verify(userRepository, never()).save(any());
        assertEquals("Edited Custom Name", editedUser.getDisplayName());
        assertEquals("https://existing.example.com/custom.png", editedUser.getAvatarUrl());
    }

    @Test
    @DisplayName("New GitHub OAuth user receives avatar_url and displayName while repeat login fills only empty avatarUrl")
    void testGitHubOAuthPopulatesAvatarUrlOnlyWhenEmpty() throws Exception {
        String email = "ghuser@example.com";
        Long githubId = 445566L;
        Map<String, Object> attrs = new HashMap<>();
        attrs.put("email", email);
        attrs.put("name", "GitHub Dev");
        attrs.put("login", "ghdev");
        attrs.put("id", githubId);
        attrs.put("avatar_url", "https://avatars.githubusercontent.com/u/445566?v=4");

        OAuth2User principal = new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                attrs,
                "id"
        );
        OAuth2AuthenticationToken token = new OAuth2AuthenticationToken(principal, principal.getAuthorities(), "github");

        User existingWithoutAvatar = User.builder()
                .id(89L)
                .email(email)
                .githubId(String.valueOf(githubId))
                .name("User Chosen Name")
                .displayName("User Chosen Name")
                .avatarUrl(null)
                .provider(AuthProvider.GITHUB)
                .emailVerified(true)
                .build();

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        when(userRepository.findByGithubId(String.valueOf(githubId))).thenReturn(Optional.of(existingWithoutAvatar));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtService.generateToken(any(User.class))).thenReturn("mock-jwt-token");
        when(jwtService.createJwtCookie("mock-jwt-token")).thenReturn(
                ResponseCookie.from("bugsnip_token", "mock-jwt-token").httpOnly(true).path("/").build()
        );

        successHandler.onAuthenticationSuccess(request, response, token);

        verify(userRepository).save(existingWithoutAvatar);
        assertEquals("User Chosen Name", existingWithoutAvatar.getDisplayName());
        assertEquals("https://avatars.githubusercontent.com/u/445566?v=4", existingWithoutAvatar.getAvatarUrl());
    }
}
