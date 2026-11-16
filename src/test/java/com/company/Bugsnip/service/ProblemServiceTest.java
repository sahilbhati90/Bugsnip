package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.judge0.Judge0SubmissionResponse;
import com.company.Bugsnip.dto.request.RunCodeRequest;
import com.company.Bugsnip.dto.request.SubmitRequest;
import com.company.Bugsnip.dto.response.ProblemDetailResponse;
import com.company.Bugsnip.dto.response.ProblemSummaryResponse;
import com.company.Bugsnip.dto.response.RunCodeResponse;
import com.company.Bugsnip.dto.response.SubmissionDetailResponse;
import com.company.Bugsnip.dto.response.SubmissionSummaryResponse;
import com.company.Bugsnip.dto.response.SubmitResponse;
import com.company.Bugsnip.entity.Difficulty;
import com.company.Bugsnip.entity.Problem;
import com.company.Bugsnip.entity.StarterCode;
import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.SubmissionVerdict;
import com.company.Bugsnip.entity.TestCase;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.InvalidLanguageException;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.ProblemRepository;
import com.company.Bugsnip.repository.SubmissionRepository;
import com.company.Bugsnip.repository.TestCaseRepository;
import com.company.Bugsnip.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProblemServiceTest {

    @Mock
    private ProblemRepository problemRepository;

    @Mock
    private TestCaseRepository testCaseRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SubmissionRepository submissionRepository;

    @Mock
    private Judge0Client judge0Client;

    @Mock
    private RateLimiterService rateLimiterService;

    @InjectMocks
    private ProblemService problemService;

    private Problem sampleProblem;
    private TestCase sampleCase1;
    private TestCase sampleCase2;
    private TestCase hiddenCase1;

    @BeforeEach
    void setUp() {
        sampleProblem = Problem.builder()
                .id(1L)
                .slug("two-sum")
                .title("Two Sum")
                .description("Given an array...")
                .difficulty(Difficulty.EASY)
                .tags(Arrays.asList("Array", "Hash Table"))
                .timeLimitMs(2000)
                .memoryLimitKb(128000)
                .starterCodes(new ArrayList<>(Collections.singletonList(
                        StarterCode.builder().language("python").code("print('hello')").build()
                )))
                .build();

        sampleCase1 = TestCase.builder()
                .id(101L)
                .problem(sampleProblem)
                .input("4\n2 7 11 15\n9")
                .expectedOutput("0 1")
                .isSample(true)
                .orderIndex(0)
                .build();

        sampleCase2 = TestCase.builder()
                .id(102L)
                .problem(sampleProblem)
                .input("3\n3 2 4\n6")
                .expectedOutput("1 2")
                .isSample(true)
                .orderIndex(1)
                .build();

        hiddenCase1 = TestCase.builder()
                .id(201L)
                .problem(sampleProblem)
                .input("hidden input")
                .expectedOutput("hidden output")
                .isSample(false)
                .orderIndex(2)
                .build();
    }

    @Test
    @DisplayName("getProblemBySlug must NEVER return hidden test cases")
    void testGetProblemBySlugNeverExposesHiddenCases() {
        when(problemRepository.findBySlug("two-sum")).thenReturn(Optional.of(sampleProblem));
        when(problemRepository.findAllByOrderByProblemNumberAsc()).thenReturn(Collections.singletonList(sampleProblem));
        // Repository returns only sample cases
        when(testCaseRepository.findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc("two-sum"))
                .thenReturn(Arrays.asList(sampleCase1, sampleCase2));

        ProblemDetailResponse response = problemService.getProblemBySlug("two-sum");

        assertNotNull(response);
        assertEquals("two-sum", response.getSlug());
        assertEquals(2, response.getSampleTestCases().size());

        // Verify none of the test cases are hidden
        for (var tc : response.getSampleTestCases()) {
            assertNotEquals("hidden input", tc.getInput());
            assertNotEquals("hidden output", tc.getExpectedOutput());
        }

        verify(testCaseRepository, times(1)).findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc("two-sum");
    }

    @Test
    @DisplayName("runCode should reject unsupported language")
    void testRunCodeRejectsUnsupportedLanguage() {
        doThrow(new InvalidLanguageException("Unsupported language: ruby"))
                .when(judge0Client).getLanguageId("ruby");

        RunCodeRequest request = RunCodeRequest.builder()
                .language("ruby")
                .sourceCode("puts 'hello'")
                .build();

        assertThrows(InvalidLanguageException.class, () ->
                problemService.runCode("two-sum", request, 1L));

        verify(rateLimiterService, times(1)).checkRateLimit(1L);
        verify(judge0Client, times(1)).getLanguageId("ruby");
        verify(problemRepository, never()).findBySlug(anyString());
    }

    @Test
    @DisplayName("runCode should reject code exceeding 64 KB")
    void testRunCodeRejectsOversizeCode() {
        // Create 65 KB string
        char[] largeChars = new char[66000];
        Arrays.fill(largeChars, 'x');
        String largeCode = new String(largeChars);

        RunCodeRequest request = RunCodeRequest.builder()
                .language("python")
                .sourceCode(largeCode)
                .build();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                problemService.runCode("two-sum", request, 1L));

        assertTrue(ex.getMessage().contains("64 KB"));
        verify(judge0Client, never()).executeBatch(anyList());
    }

    @Test
    @DisplayName("runCode executes only sample cases and returns Accepted when all pass")
    void testRunCodeSuccess() {
        when(judge0Client.getLanguageId("python")).thenReturn(71);
        when(problemRepository.findBySlug("two-sum")).thenReturn(Optional.of(sampleProblem));
        when(testCaseRepository.findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc("two-sum"))
                .thenReturn(Arrays.asList(sampleCase1, sampleCase2));

        when(judge0Client.executeBatch(anyList())).thenReturn(Arrays.asList(
                Judge0SubmissionResponse.builder().statusId(3).stdout("0 1\n").build(),
                Judge0SubmissionResponse.builder().statusId(3).stdout("1 2\n").build()
        ));

        RunCodeRequest request = RunCodeRequest.builder()
                .language("python")
                .sourceCode("code...")
                .build();

        RunCodeResponse response = problemService.runCode("two-sum", request, 1L);

        assertNotNull(response);
        assertTrue(response.isAllPassed());
        assertEquals("Accepted", response.getStatus());
        assertEquals(2, response.getTotalPassed());
        assertEquals(2, response.getTotalCases());
    }

    @Test
    @DisplayName("submitCode executes all cases and records Accepted when all pass")
    void testSubmitCodeSuccess() {
        User user = User.builder().id(10L).name("Tester").email("tester@example.com").build();
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(problemRepository.findBySlug("two-sum")).thenReturn(Optional.of(sampleProblem));
        when(testCaseRepository.findByProblemSlugOrderByOrderIndexAsc("two-sum"))
                .thenReturn(Arrays.asList(sampleCase1, sampleCase2, hiddenCase1));
        when(judge0Client.getLanguageId("python")).thenReturn(71);

        when(judge0Client.executeBatch(anyList())).thenReturn(Arrays.asList(
                Judge0SubmissionResponse.builder().statusId(3).stdout("0 1\n").time("0.02").memory(4096).build(),
                Judge0SubmissionResponse.builder().statusId(3).stdout("1 2\n").time("0.01").memory(4000).build(),
                Judge0SubmissionResponse.builder().statusId(3).stdout("hidden output\n").time("0.03").memory(4200).build()
        ));

        when(submissionRepository.save(any(Submission.class))).thenAnswer(invocation -> {
            Submission s = invocation.getArgument(0);
            s.setId(100L);
            return s;
        });

        SubmitRequest request = SubmitRequest.builder()
                .language("python")
                .sourceCode("def solve(): pass")
                .build();

        SubmitResponse response = problemService.submitCode("two-sum", request, 10L);

        assertNotNull(response);
        assertEquals(SubmissionVerdict.ACCEPTED, response.getVerdict());
        assertEquals(3, response.getPassedCount());
        assertEquals(3, response.getTotalCount());
        assertEquals(100L, response.getId());
        assertNull(response.getFailedCaseNumber());
        verify(submissionRepository, times(1)).save(any(Submission.class));
    }

    @Test
    @DisplayName("submitCode fails on hidden test case and hides test case details")
    void testSubmitCodeFailsOnHiddenCase() {
        User user = User.builder().id(10L).name("Tester").email("tester@example.com").build();
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(problemRepository.findBySlug("two-sum")).thenReturn(Optional.of(sampleProblem));
        when(testCaseRepository.findByProblemSlugOrderByOrderIndexAsc("two-sum"))
                .thenReturn(Arrays.asList(sampleCase1, sampleCase2, hiddenCase1));
        when(judge0Client.getLanguageId("python")).thenReturn(71);

        // Sample 1 & 2 pass, hidden case 3 produces wrong output
        when(judge0Client.executeBatch(anyList())).thenReturn(Arrays.asList(
                Judge0SubmissionResponse.builder().statusId(3).stdout("0 1\n").time("0.02").build(),
                Judge0SubmissionResponse.builder().statusId(3).stdout("1 2\n").time("0.01").build(),
                Judge0SubmissionResponse.builder().statusId(4).stdout("99 99\n").time("0.03").build()
        ));

        when(submissionRepository.save(any(Submission.class))).thenAnswer(invocation -> {
            Submission s = invocation.getArgument(0);
            s.setId(101L);
            return s;
        });

        SubmitRequest request = SubmitRequest.builder()
                .language("python")
                .sourceCode("def solve(): pass")
                .build();

        SubmitResponse response = problemService.submitCode("two-sum", request, 10L);

        assertNotNull(response);
        assertEquals(SubmissionVerdict.WRONG_ANSWER, response.getVerdict());
        assertEquals(2, response.getPassedCount());
        assertEquals(3, response.getTotalCount());
        assertEquals(3, response.getFailedCaseNumber()); // 1-based index
        assertEquals(Boolean.FALSE, response.getFailedCaseIsSample());
        assertNull(response.getSampleTestCaseResult()); // Critical: must be null for hidden case!
    }

    @Test
    @DisplayName("getSubmissionDetail prevents cross-user access (returns 404)")
    void testGetSubmissionDetailUserIsolation() {
        User owner = User.builder().id(10L).build();
        Submission sub = Submission.builder()
                .id(50L)
                .user(owner)
                .problem(sampleProblem)
                .language("python")
                .sourceCode("secret")
                .verdict(SubmissionVerdict.ACCEPTED)
                .build();

        when(submissionRepository.findById(50L)).thenReturn(Optional.of(sub));

        // User 20 tries to read User 10's submission -> should throw ResourceNotFoundException
        assertThrows(ResourceNotFoundException.class, () ->
                problemService.getSubmissionDetail(50L, 20L));

        // User 10 reads own submission -> should succeed
        SubmissionDetailResponse detail = problemService.getSubmissionDetail(50L, 10L);
        assertNotNull(detail);
        assertEquals("secret", detail.getSourceCode());
    }

    @Test
    @DisplayName("getAllUserSubmissions returns list of user submissions mapped properly")
    void testGetAllUserSubmissions() {
        User owner = User.builder().id(10L).build();
        Submission sub1 = Submission.builder()
                .id(101L)
                .user(owner)
                .problem(sampleProblem)
                .language("python")
                .verdict(SubmissionVerdict.ACCEPTED)
                .passedCount(3)
                .totalCount(3)
                .runtimeMs(45L)
                .memoryKb(12345L)
                .build();

        when(submissionRepository.findByUserIdOrderByCreatedAtDesc(10L))
                .thenReturn(List.of(sub1));

        var result = problemService.getAllUserSubmissions(10L);
        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals(101L, result.get(0).getId());
        assertEquals("two-sum", result.get(0).getProblemSlug());
        assertEquals("Two Sum", result.get(0).getProblemTitle());
        assertEquals(SubmissionVerdict.ACCEPTED, result.get(0).getVerdict());
    }

    @Test
    @DisplayName("getAllUserSubmissions throws IllegalArgumentException when userId is null")
    void testGetAllUserSubmissionsNullUserId() {
        assertThrows(IllegalArgumentException.class, () ->
                problemService.getAllUserSubmissions(null));
    }
}

