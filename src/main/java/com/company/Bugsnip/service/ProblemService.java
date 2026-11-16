package com.company.Bugsnip.service;

import com.company.Bugsnip.dto.judge0.Judge0SubmissionRequest;
import com.company.Bugsnip.dto.judge0.Judge0SubmissionResponse;
import com.company.Bugsnip.dto.request.RunCodeRequest;
import com.company.Bugsnip.dto.request.SubmitRequest;
import com.company.Bugsnip.dto.response.ProblemDetailResponse;
import com.company.Bugsnip.dto.response.ProblemSummaryResponse;
import com.company.Bugsnip.dto.response.RunCodeResponse;
import com.company.Bugsnip.dto.response.SampleTestCaseResponse;
import com.company.Bugsnip.dto.response.SubmissionDetailResponse;
import com.company.Bugsnip.dto.response.SubmissionSummaryResponse;
import com.company.Bugsnip.dto.response.SubmitResponse;
import com.company.Bugsnip.dto.response.TestCaseRunResult;
import com.company.Bugsnip.dto.response.UserSubmissionResponse;
import com.company.Bugsnip.entity.Difficulty;
import com.company.Bugsnip.entity.Problem;
import com.company.Bugsnip.entity.Submission;
import com.company.Bugsnip.entity.SubmissionVerdict;
import com.company.Bugsnip.entity.TestCase;
import com.company.Bugsnip.entity.User;
import com.company.Bugsnip.exception.ResourceNotFoundException;
import com.company.Bugsnip.repository.ProblemRepository;
import com.company.Bugsnip.repository.SubmissionRepository;
import com.company.Bugsnip.repository.TestCaseRepository;
import com.company.Bugsnip.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProblemService {

    private static final int MAX_SOURCE_CODE_BYTES = 65536; // 64 KB

    private final ProblemRepository problemRepository;
    private final TestCaseRepository testCaseRepository;
    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final Judge0Client judge0Client;
    private final RateLimiterService rateLimiterService;

    @Transactional(readOnly = true)
    public List<ProblemSummaryResponse> getAllProblems(Difficulty difficulty, String tag, String search) {
        String cleanTag = StringUtils.hasText(tag) ? tag.trim() : null;
        String cleanSearch = StringUtils.hasText(search) ? search.trim() : null;

        List<Problem> problems = problemRepository.searchProblems(difficulty, cleanTag, cleanSearch);
        return problems.stream()
                .map(p -> ProblemSummaryResponse.builder()
                        .id(p.getId())
                        .problemNumber(p.getProblemNumber())
                        .slug(p.getSlug())
                        .title(p.getTitle())
                        .difficulty(p.getDifficulty())
                        .tags(new ArrayList<>(p.getTags()))
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProblemDetailResponse getProblemBySlug(String slug) {
        Problem problem = problemRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found with slug: " + slug));

        // Compute prevSlug and nextSlug based on problemNumber order
        List<Problem> allProblems = problemRepository.findAllByOrderByProblemNumberAsc();
        String prevSlug = null;
        String nextSlug = null;
        for (int i = 0; i < allProblems.size(); i++) {
            if (allProblems.get(i).getSlug().equalsIgnoreCase(slug)) {
                if (i > 0) {
                    prevSlug = allProblems.get(i - 1).getSlug();
                }
                if (i < allProblems.size() - 1) {
                    nextSlug = allProblems.get(i + 1).getSlug();
                }
                break;
            }
        }

        // Load ONLY sample test cases. Hidden test cases must NEVER be exposed in the response.
        List<TestCase> sampleTestCases = testCaseRepository.findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc(slug);

        List<SampleTestCaseResponse> sampleResponses = sampleTestCases.stream()
                .map(tc -> SampleTestCaseResponse.builder()
                        .id(tc.getId())
                        .orderIndex(tc.getOrderIndex())
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .build())
                .collect(Collectors.toList());

        Map<String, String> starterCodesMap = new HashMap<>();
        if (problem.getStarterCodes() != null) {
            problem.getStarterCodes().forEach(sc ->
                    starterCodesMap.put(sc.getLanguage().toLowerCase(), sc.getCode()));
        }

        return ProblemDetailResponse.builder()
                .id(problem.getId())
                .problemNumber(problem.getProblemNumber())
                .prevSlug(prevSlug)
                .nextSlug(nextSlug)
                .slug(problem.getSlug())
                .title(problem.getTitle())
                .description(problem.getDescription())
                .difficulty(problem.getDifficulty())
                .tags(new ArrayList<>(problem.getTags()))
                .constraintsText(problem.getConstraintsText())
                .timeLimitMs(problem.getTimeLimitMs())
                .memoryLimitKb(problem.getMemoryLimitKb())
                .sampleTestCases(sampleResponses)
                .starterCodes(starterCodesMap)
                .build();
    }

    @Transactional(readOnly = true)
    public RunCodeResponse runCode(String slug, RunCodeRequest request, Long userId) {
        // 1. Enforce rate limiting per user
        rateLimiterService.checkRateLimit(userId);

        // 2. Validate language and code size
        if (request.getSourceCode() != null && request.getSourceCode().getBytes().length > MAX_SOURCE_CODE_BYTES) {
            throw new IllegalArgumentException("Source code exceeds maximum allowed size of 64 KB");
        }

        int languageId = judge0Client.getLanguageId(request.getLanguage());

        // 3. Find problem and ONLY sample test cases
        Problem problem = problemRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found with slug: " + slug));

        List<TestCase> sampleCases = testCaseRepository.findByProblemSlugAndIsSampleTrueOrderByOrderIndexAsc(slug);
        if (sampleCases.isEmpty()) {
            return RunCodeResponse.builder()
                    .allPassed(true)
                    .status("Accepted")
                    .totalPassed(0)
                    .totalCases(0)
                    .testCases(Collections.emptyList())
                    .build();
        }

        // 4. Build Judge0 submissions for sample cases
        double cpuLimitSec = Math.min(5.0, Math.max(0.5, problem.getTimeLimitMs() / 1000.0));
        int memoryLimitKb = Math.min(256000, Math.max(16000, problem.getMemoryLimitKb()));

        List<Judge0SubmissionRequest> submissions = sampleCases.stream()
                .map(tc -> Judge0SubmissionRequest.builder()
                        .languageId(languageId)
                        .sourceCode(request.getSourceCode())
                        .stdin(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .cpuTimeLimit(cpuLimitSec)
                        .memoryLimit(memoryLimitKb)
                        .build())
                .collect(Collectors.toList());

        // 5. Submit to Judge0 and await results
        List<Judge0SubmissionResponse> judge0Responses = judge0Client.executeBatch(submissions);

        // 6. Evaluate per-case results
        List<TestCaseRunResult> testCaseResults = new ArrayList<>();
        int passedCount = 0;
        String firstFailureStatus = null;
        String sharedCompileOutput = null;

        for (int i = 0; i < sampleCases.size(); i++) {
            TestCase tc = sampleCases.get(i);
            Judge0SubmissionResponse res = (i < judge0Responses.size())
                    ? judge0Responses.get(i)
                    : Judge0SubmissionResponse.builder().statusId(13).build();

            int statusId = res.getStatusId() != null ? res.getStatusId() : 13;
            String status = res.getStatusDescription();
            boolean passed = false;

            if (statusId == 6) { // Compilation Error
                status = "Compilation Error";
                if (sharedCompileOutput == null && StringUtils.hasText(res.getCompileOutput())) {
                    sharedCompileOutput = res.getCompileOutput();
                }
            } else if (statusId == 5) { // Time Limit Exceeded
                status = "Time Limit Exceeded";
            } else if (statusId >= 7 && statusId <= 12) { // Runtime Error
                status = "Runtime Error";
            } else {
                // For Status 3 (Accepted) or 4 (Wrong Answer), apply standard whitespace-trimming comparison
                boolean matched = OutputComparisonUtil.compareOutputs(res.getStdout(), tc.getExpectedOutput());
                if (matched) {
                    passed = true;
                    status = "Accepted";
                    passedCount++;
                } else {
                    passed = false;
                    status = "Wrong Answer";
                }
            }

            if (!passed && firstFailureStatus == null) {
                firstFailureStatus = status;
            }

            testCaseResults.add(TestCaseRunResult.builder()
                    .testCaseId(tc.getId())
                    .orderIndex(tc.getOrderIndex())
                    .input(tc.getInput())
                    .expectedOutput(tc.getExpectedOutput())
                    .actualOutput(res.getStdout() != null ? res.getStdout() : "")
                    .status(status)
                    .passed(passed)
                    .time(res.getFormattedTime())
                    .memory(res.getFormattedMemory())
                    .stderr(res.getStderr())
                    .compileOutput(res.getCompileOutput())
                    .build());
        }

        boolean allPassed = (passedCount == sampleCases.size());
        String overallStatus;
        if (sharedCompileOutput != null || "Compilation Error".equals(firstFailureStatus)) {
            overallStatus = "Compilation Error";
        } else if (allPassed) {
            overallStatus = "Accepted";
        } else {
            overallStatus = firstFailureStatus != null ? firstFailureStatus : "Wrong Answer";
        }

        return RunCodeResponse.builder()
                .allPassed(allPassed)
                .status(overallStatus)
                .compileOutput(sharedCompileOutput)
                .totalPassed(passedCount)
                .totalCases(sampleCases.size())
                .testCases(testCaseResults)
                .build();
    }

    @Transactional
    public SubmitResponse submitCode(String slug, SubmitRequest request, Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID is required to submit code.");
        }

        // 1. Rate limiting check (max 5 per minute per user)
        rateLimiterService.checkSubmitRateLimit(userId);

        // 2. In-flight check: only 1 active submission per user per problem
        rateLimiterService.acquireInFlight(userId, slug);

        try {
            // 3. Validate code size
            if (request.getSourceCode() != null && request.getSourceCode().getBytes().length > MAX_SOURCE_CODE_BYTES) {
                throw new IllegalArgumentException("Source code exceeds maximum allowed size of 64 KB");
            }

            int languageId = judge0Client.getLanguageId(request.getLanguage());

            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

            Problem problem = problemRepository.findBySlug(slug)
                    .orElseThrow(() -> new ResourceNotFoundException("Problem not found with slug: " + slug));

            // Load ALL test cases (sample + hidden) in order_index order
            List<TestCase> allCases = testCaseRepository.findByProblemSlugOrderByOrderIndexAsc(slug);
            if (allCases.isEmpty()) {
                throw new IllegalStateException("Problem has no test cases configured.");
            }

            double cpuLimitSec = Math.min(5.0, Math.max(0.5, problem.getTimeLimitMs() / 1000.0));
            int memoryLimitKb = Math.min(256000, Math.max(16000, problem.getMemoryLimitKb()));

            List<Judge0SubmissionRequest> submissions = allCases.stream()
                    .map(tc -> Judge0SubmissionRequest.builder()
                            .languageId(languageId)
                            .sourceCode(request.getSourceCode())
                            .stdin(tc.getInput())
                            .expectedOutput(tc.getExpectedOutput())
                            .cpuTimeLimit(cpuLimitSec)
                            .memoryLimit(memoryLimitKb)
                            .build())
                    .collect(Collectors.toList());

            // 4. Send batch to Judge0. If Judge0 fails or is down, throws Judge0UnavailableException and no submission is saved.
            List<Judge0SubmissionResponse> judge0Responses = judge0Client.executeBatch(submissions);

            // 5. Evaluate all test case outcomes
            int passedCount = 0;
            SubmissionVerdict overallVerdict = null;
            Integer firstFailingCaseIndex = null;
            Boolean firstFailingIsSample = null;
            TestCaseRunResult sampleTestCaseResult = null;
            String sharedErrorMessage = null;
            long maxRuntimeMs = 0L;
            long maxMemoryKb = 0L;

            // First check if any case returned compilation error (status_id = 6)
            for (Judge0SubmissionResponse res : judge0Responses) {
                if (res.getStatusId() != null && res.getStatusId() == 6) {
                    overallVerdict = SubmissionVerdict.COMPILATION_ERROR;
                    sharedErrorMessage = res.getCompileOutput();
                    break;
                }
            }

            if (overallVerdict == SubmissionVerdict.COMPILATION_ERROR) {
                passedCount = 0;
            } else {
                for (int i = 0; i < allCases.size(); i++) {
                    TestCase tc = allCases.get(i);
                    Judge0SubmissionResponse res = (i < judge0Responses.size())
                            ? judge0Responses.get(i)
                            : Judge0SubmissionResponse.builder().statusId(13).build();

                    int statusId = res.getStatusId() != null ? res.getStatusId() : 13;

                    // Parse runtime (time is in seconds)
                    if (res.getTime() != null) {
                        try {
                            long ms = Math.round(Double.parseDouble(res.getTime()) * 1000.0);
                            if (ms > maxRuntimeMs) maxRuntimeMs = ms;
                        } catch (NumberFormatException ignored) {}
                    }

                    // Parse memory (memory is in KB)
                    if (res.getMemory() != null) {
                        try {
                            long kb = Math.round(Double.parseDouble(String.valueOf(res.getMemory())));
                            if (kb > maxMemoryKb) maxMemoryKb = kb;
                        } catch (NumberFormatException ignored) {}
                    }

                    boolean casePassed = false;
                    SubmissionVerdict caseVerdict;

                    if (statusId == 5) {
                        caseVerdict = SubmissionVerdict.TIME_LIMIT_EXCEEDED;
                    } else if (statusId >= 7 && statusId <= 12) {
                        caseVerdict = SubmissionVerdict.RUNTIME_ERROR;
                    } else if (statusId == 13) {
                        caseVerdict = SubmissionVerdict.INTERNAL_ERROR;
                    } else {
                        boolean matched = OutputComparisonUtil.compareOutputs(res.getStdout(), tc.getExpectedOutput());
                        if (matched) {
                            casePassed = true;
                            caseVerdict = SubmissionVerdict.ACCEPTED;
                            passedCount++;
                        } else {
                            casePassed = false;
                            caseVerdict = SubmissionVerdict.WRONG_ANSWER;
                        }
                    }

                    if (!casePassed && overallVerdict == null) {
                        overallVerdict = caseVerdict;
                        firstFailingCaseIndex = i;
                        firstFailingIsSample = tc.isSample();

                        if (StringUtils.hasText(res.getStderr())) {
                            sharedErrorMessage = res.getStderr();
                        }

                        // If the failing case is a SAMPLE case, include full details for the user
                        if (tc.isSample()) {
                            sampleTestCaseResult = TestCaseRunResult.builder()
                                    .testCaseId(tc.getId())
                                    .orderIndex(tc.getOrderIndex())
                                    .input(tc.getInput())
                                    .expectedOutput(tc.getExpectedOutput())
                                    .actualOutput(res.getStdout() != null ? res.getStdout() : "")
                                    .status(res.getStatusDescription())
                                    .passed(false)
                                    .time(res.getFormattedTime())
                                    .memory(res.getFormattedMemory())
                                    .stderr(res.getStderr())
                                    .compileOutput(res.getCompileOutput())
                                    .build();
                        }
                        // If it's a hidden testcase, NEVER expose input or expectedOutput!
                    }
                }

                if (passedCount == allCases.size()) {
                    overallVerdict = SubmissionVerdict.ACCEPTED;
                } else if (overallVerdict == null) {
                    overallVerdict = SubmissionVerdict.WRONG_ANSWER;
                }
            }

            // 6. Record and persist the submission in DB
            Submission submission = Submission.builder()
                    .user(user)
                    .problem(problem)
                    .language(request.getLanguage().toLowerCase())
                    .sourceCode(request.getSourceCode())
                    .verdict(overallVerdict)
                    .passedCount(passedCount)
                    .totalCount(allCases.size())
                    .runtimeMs(maxRuntimeMs > 0 ? maxRuntimeMs : null)
                    .memoryKb(maxMemoryKb > 0 ? maxMemoryKb : null)
                    .errorMessage(sharedErrorMessage)
                    .build();

            submission = submissionRepository.save(submission);

            return SubmitResponse.builder()
                    .id(submission.getId())
                    .verdict(overallVerdict)
                    .passedCount(passedCount)
                    .totalCount(allCases.size())
                    .runtimeMs(maxRuntimeMs > 0 ? maxRuntimeMs : null)
                    .memoryKb(maxMemoryKb > 0 ? maxMemoryKb : null)
                    .errorMessage(sharedErrorMessage)
                    .failedCaseNumber(firstFailingCaseIndex != null ? (firstFailingCaseIndex + 1) : null)
                    .failedCaseIsSample(firstFailingIsSample)
                    .sampleTestCaseResult(sampleTestCaseResult)
                    .build();

        } finally {
            rateLimiterService.releaseInFlight(userId, slug);
        }
    }

    @Transactional(readOnly = true)
    public List<SubmissionSummaryResponse> getUserSubmissions(String slug, Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID is required to fetch submissions.");
        }

        List<Submission> submissions = submissionRepository.findByUserIdAndProblemSlugOrderByCreatedAtDesc(userId, slug);
        return submissions.stream()
                .map(s -> SubmissionSummaryResponse.builder()
                        .id(s.getId())
                        .language(s.getLanguage())
                        .verdict(s.getVerdict())
                        .passedCount(s.getPassedCount())
                        .totalCount(s.getTotalCount())
                        .runtimeMs(s.getRuntimeMs())
                        .memoryKb(s.getMemoryKb())
                        .createdAt(s.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserSubmissionResponse> getAllUserSubmissions(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID is required to fetch submissions.");
        }

        List<Submission> submissions = submissionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return submissions.stream()
                .map(UserSubmissionResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SubmissionDetailResponse getSubmissionDetail(Long submissionId, Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID is required to fetch submission detail.");
        }

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));

        // Enforce user isolation: User A cannot read User B's submission (returns 404)
        if (!submission.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Submission not found with id: " + submissionId);
        }

        return SubmissionDetailResponse.builder()
                .id(submission.getId())
                .problemSlug(submission.getProblem().getSlug())
                .problemTitle(submission.getProblem().getTitle())
                .language(submission.getLanguage())
                .sourceCode(submission.getSourceCode())
                .verdict(submission.getVerdict())
                .passedCount(submission.getPassedCount())
                .totalCount(submission.getTotalCount())
                .runtimeMs(submission.getRuntimeMs())
                .memoryKb(submission.getMemoryKb())
                .errorMessage(submission.getErrorMessage())
                .createdAt(submission.getCreatedAt())
                .build();
    }
}
