package com.company.Bugsnip.security;

import com.company.Bugsnip.exception.OAuth2AuthenticationProcessingException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private final RestClient restClient = RestClient.create();

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        OAuth2User oAuth2User = super.loadUser(userRequest);

        String registrationId = userRequest.getClientRegistration().getRegistrationId();
        Map<String, Object> attributes = new HashMap<>(oAuth2User.getAttributes());

        String email = (String) attributes.get("email");
        String name = (String) attributes.get("name");

        if ("github".equalsIgnoreCase(registrationId)) {
            log.info("Querying GitHub /user/emails API for primary verified email...");
            String verifiedEmail = fetchGitHubPrimaryEmail(userRequest.getAccessToken().getTokenValue());
            if (!StringUtils.hasText(verifiedEmail)) {
                log.warn("GitHub user does not have a verified email address.");
                throw new OAuth2AuthenticationProcessingException("no_verified_email");
            }
            email = verifiedEmail;
            attributes.put("email", email);

            if (!StringUtils.hasText(name)) {
                // Fallback to GitHub login handle
                name = (String) attributes.get("login");
                if (!StringUtils.hasText(name)) {
                    name = email.split("@")[0];
                }
                attributes.put("name", name);
            }
        } else if ("google".equalsIgnoreCase(registrationId)) {
            if (!StringUtils.hasText(email)) {
                throw new OAuth2AuthenticationProcessingException("Could not retrieve email from Google account.");
            }
            if (!StringUtils.hasText(name)) {
                name = email.split("@")[0];
                attributes.put("name", name);
            }
        }

        String userNameAttributeName = userRequest.getClientRegistration()
                .getProviderDetails().getUserInfoEndpoint().getUserNameAttributeName();

        if (!StringUtils.hasText(userNameAttributeName)) {
            userNameAttributeName = "github".equalsIgnoreCase(registrationId) ? "id" : "email";
        }

        return new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                attributes,
                userNameAttributeName
        );
    }

    private String fetchGitHubPrimaryEmail(String accessToken) {
        try {
            List<Map<String, Object>> emails = restClient.get()
                    .uri("https://api.github.com/user/emails")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {});

            if (emails != null && !emails.isEmpty()) {
                // Priority 1: Primary and verified
                for (Map<String, Object> emailObj : emails) {
                    Boolean primary = (Boolean) emailObj.get("primary");
                    Boolean verified = (Boolean) emailObj.get("verified");
                    if (Boolean.TRUE.equals(primary) && Boolean.TRUE.equals(verified)) {
                        return (String) emailObj.get("email");
                    }
                }
                // Priority 2: Any verified
                for (Map<String, Object> emailObj : emails) {
                    Boolean verified = (Boolean) emailObj.get("verified");
                    if (Boolean.TRUE.equals(verified)) {
                        return (String) emailObj.get("email");
                    }
                }
                // Never fall back to unverified emails
            }
        } catch (Exception ex) {
            log.error("Failed to fetch email from GitHub /user/emails API", ex);
        }
        return null;
    }
}
