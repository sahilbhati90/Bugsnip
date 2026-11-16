package com.company.Bugsnip.controller;

import com.company.Bugsnip.dto.response.SubmissionDetailResponse;
import com.company.Bugsnip.dto.response.UserSubmissionResponse;
import com.company.Bugsnip.entity.SubmissionVerdict;
import com.company.Bugsnip.exception.GlobalExceptionHandler;
import com.company.Bugsnip.security.UserPrincipal;
import com.company.Bugsnip.service.ProblemService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class SubmissionControllerTest {

    @Mock
    private ProblemService problemService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        SubmissionController controller = new SubmissionController(problemService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private Authentication authenticateUser(Long userId, String email) {
        UserPrincipal principal = new UserPrincipal(
                userId,
                "Tester",
                email,
                "password",
                null,
                null,
                null,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
        );
        Authentication auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                principal.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
        return auth;
    }

    @Test
    @DisplayName("GET /api/submissions returns 401 when unauthenticated")
    void getMySubmissions_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/submissions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/submissions returns list when authenticated")
    void getMySubmissions_authenticated_returnsList() throws Exception {
        Authentication auth = authenticateUser(42L, "user@example.com");

        UserSubmissionResponse sub = UserSubmissionResponse.builder()
                .id(999L)
                .problemId(1L)
                .problemSlug("two-sum")
                .problemTitle("Two Sum")
                .language("python")
                .verdict(SubmissionVerdict.ACCEPTED)
                .passedCount(5)
                .totalCount(5)
                .runtimeMs(30L)
                .memoryKb(10000L)
                .createdAt(LocalDateTime.now())
                .build();

        when(problemService.getAllUserSubmissions(42L)).thenReturn(List.of(sub));

        mockMvc.perform(get("/api/submissions").principal(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(999))
                .andExpect(jsonPath("$[0].problemSlug").value("two-sum"))
                .andExpect(jsonPath("$[0].problemTitle").value("Two Sum"))
                .andExpect(jsonPath("$[0].verdict").value("ACCEPTED"))
                .andExpect(jsonPath("$[0].passedCount").value(5));
    }
}
