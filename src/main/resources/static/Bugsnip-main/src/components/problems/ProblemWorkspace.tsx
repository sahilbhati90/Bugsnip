import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { apiFetch, ApiError } from '../../lib/api';
import { getCurrentUser, type User } from '../../lib/auth';
import {
  Bug,
  Play,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Code2,
  Maximize2,
  Minimize2,
  RotateCcw,
  AlignLeft,
  Copy,
  Check,
  Terminal,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  ChevronDown,
  ChevronUp,
  Loader2,
  FileText,
  Users,
  History,
  LogIn,
  ArrowLeft,
  Download,
  Calendar,
} from 'lucide-react';

export interface SampleTestCase {
  id: number;
  orderIndex: number;
  input: string;
  expectedOutput: string;
}

export interface TestCaseRunResult {
  testCaseId: number;
  orderIndex: number;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  status: string;
  passed: boolean;
  time?: string;
  memory?: string;
  stderr?: string;
  compileOutput?: string;
}

export interface RunCodeResponse {
  allPassed: boolean;
  status: string;
  compileOutput?: string;
  totalPassed: number;
  totalCases: number;
  testCases: TestCaseRunResult[];
}

export interface SubmitResponse {
  id: number;
  verdict: string;
  passedCount: number;
  totalCount: number;
  runtimeMs?: number | null;
  memoryKb?: number | null;
  errorMessage?: string | null;
  failedCaseNumber?: number | null;
  failedCaseIsSample?: boolean | null;
  sampleTestCaseResult?: TestCaseRunResult | null;
}

export interface SubmissionSummary {
  id: number;
  language: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
  runtimeMs?: number | null;
  memoryKb?: number | null;
  createdAt: string;
}

export interface SubmissionDetail {
  id: number;
  problemSlug: string;
  problemTitle: string;
  language: string;
  sourceCode: string;
  verdict: string;
  passedCount: number;
  totalCount: number;
  runtimeMs?: number | null;
  memoryKb?: number | null;
  errorMessage?: string | null;
  createdAt: string;
}

export interface ProblemSummary {
  id?: number;
  problemNumber?: number;
  slug: string;
  title: string;
}

export interface ProblemData {
  id: number;
  problemNumber?: number;
  prevSlug?: string | null;
  nextSlug?: string | null;
  slug: string;
  title: string;
  difficulty: string;
  tags: string[];
  descriptionHtml?: string;
  constraintsText?: string;
  timeLimitMs: number;
  memoryLimitKb: number;
  sampleTestCases: SampleTestCase[];
  starterCodes: Record<string, string>;
}

export interface ProblemWorkspaceProps {
  problem: ProblemData;
  allProblems?: ProblemSummary[];
}

const LANGUAGES = [
  { key: 'python', label: 'Python (3.x)', monacoLang: 'python' },
  { key: 'java', label: 'Java (OpenJDK)', monacoLang: 'java' },
  { key: 'cpp', label: 'C++ (GCC)', monacoLang: 'cpp' },
  { key: 'javascript', label: 'JavaScript (Node.js)', monacoLang: 'javascript' },
];

export const ProblemWorkspace: React.FC<ProblemWorkspaceProps> = ({ problem, allProblems = [] }) => {
  // Left pane active tab
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'submissions'>('description');

  // Selected language and code store
  const [selectedLanguage, setSelectedLanguage] = useState<string>('python');
  const [codes, setCodes] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    LANGUAGES.forEach((lang) => {
      init[lang.key] = problem.starterCodes?.[lang.key] || '';
    });
    return init;
  });

  // Editor metadata
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Layout splits
  const [splitX, setSplitX] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('bugsnip_split_x');
      if (saved) return Math.min(75, Math.max(25, parseFloat(saved)));
    } catch {
      // ignore
    }
    return 44;
  });

  const [splitY, setSplitY] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('bugsnip_split_y');
      if (saved) return Math.min(85, Math.max(25, parseFloat(saved)));
    } catch {
      // ignore
    }
    return 64;
  });

  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState<boolean>(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'description' | 'code' | 'console'>('code');

  // Dragging states
  const [isDraggingX, setIsDraggingX] = useState<boolean>(false);
  const [isDraggingY, setIsDraggingY] = useState<boolean>(false);

  // Execution states (Run)
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<RunCodeResponse | null>(null);

  // Execution states (Submit)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null);
  const [lastExecutionMode, setLastExecutionMode] = useState<'run' | 'submit' | null>(null);

  // Console state
  const [activeConsoleTab, setActiveConsoleTab] = useState<'testcase' | 'result'>('testcase');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  // Submissions state
  const [submissionsList, setSubmissionsList] = useState<SubmissionSummary[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState<boolean>(false);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<number | null>(null);
  const [submissionDetail, setSubmissionDetail] = useState<SubmissionDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [codeLoadedToast, setCodeLoadedToast] = useState<boolean>(false);

  // User auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [compileCopied, setCompileCopied] = useState<boolean>(false);

  const editorRef = useRef<any>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<any>(null);

  // Check user session
  useEffect(() => {
    getCurrentUser().then((user) => {
      setCurrentUser(user);
    });
  }, []);

  // Fetch submissions list when tab is selected or after submission
  const fetchSubmissions = useCallback(async () => {
    try {
      setLoadingSubmissions(true);
      const res = await apiFetch<SubmissionSummary[]>(`/api/problems/${problem.slug}/submissions`);
      setSubmissionsList(res || []);
    } catch {
      setSubmissionsList([]);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [problem.slug]);

  useEffect(() => {
    if (activeLeftTab === 'submissions' && currentUser) {
      fetchSubmissions();
    }
  }, [activeLeftTab, currentUser, fetchSubmissions]);

  // Load single submission detail
  const handleViewSubmissionDetail = async (id: number) => {
    try {
      setSelectedSubmissionId(id);
      setLoadingDetail(true);
      const res = await apiFetch<SubmissionDetail>(`/api/submissions/${id}`);
      setSubmissionDetail(res);
    } catch (err: any) {
      setSubmissionDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Load submitted code into editor
  const handleLoadSubmissionIntoEditor = () => {
    if (!submissionDetail) return;
    const langKey = submissionDetail.language.toLowerCase();
    setSelectedLanguage(langKey);
    setCodes((prev) => ({
      ...prev,
      [langKey]: submissionDetail.sourceCode,
    }));
    try {
      localStorage.setItem(`bugsnip_draft_${problem.slug}_${langKey}`, submissionDetail.sourceCode);
    } catch {
      // ignore
    }
    setCodeLoadedToast(true);
    setTimeout(() => setCodeLoadedToast(false), 2500);
    // On mobile switch to code tab
    setActiveMobileTab('code');
  };

  // Load drafts from localStorage
  useEffect(() => {
    setCodes((prev) => {
      const updated = { ...prev };
      LANGUAGES.forEach((lang) => {
        try {
          const draft = localStorage.getItem(`bugsnip_draft_${problem.slug}_${lang.key}`);
          if (draft && draft.trim().length > 0) {
            updated[lang.key] = draft;
          }
        } catch {
          // ignore
        }
      });
      return updated;
    });
  }, [problem.slug]);

  // Handle Monaco mount
  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;

    // Track cursor
    editor.onDidChangeCursorPosition((e: any) => {
      setCursorPos({
        line: e.position.lineNumber,
        col: e.position.column,
      });
    });
  };

  // Re-layout editor on resize/split changes
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.layout();
    }
  }, [splitX, splitY, isConsoleCollapsed, isFullscreen]);

  // Code change handler with debounce autosave
  const handleCodeChange = (newCode: string | undefined) => {
    const val = newCode || '';
    setCodes((prev) => ({
      ...prev,
      [selectedLanguage]: val,
    }));

    setSaveStatus('saving');
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(`bugsnip_draft_${problem.slug}_${selectedLanguage}`, val);
      } catch {
        // ignore
      }
      setSaveStatus('saved');
    }, 600);
  };

  // Format code action using Monaco's native formatter
  const handleFormatCode = async () => {
    if (editorRef.current) {
      try {
        const action = editorRef.current.getAction('editor.action.formatDocument');
        if (action) {
          await action.run();
        }
      } catch {
        // ignore
      }
    }
  };

  // Reset to starter code action
  const handleResetStarterCode = () => {
    const starter = problem.starterCodes?.[selectedLanguage] || '';
    setCodes((prev) => ({
      ...prev,
      [selectedLanguage]: starter,
    }));
    try {
      localStorage.setItem(`bugsnip_draft_${problem.slug}_${selectedLanguage}`, starter);
    } catch {
      // ignore
    }
    setShowResetConfirm(false);
    setSaveStatus('saved');
  };

  // Run Code execution against sample test cases
  const handleRunCode = async () => {
    if (isRunning || isSubmitting) return;

    if (!currentUser) {
      const nextPath = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${nextPath}`;
      return;
    }

    setIsRunning(true);
    setErrorMessage(null);
    setErrorCode(null);
    setActiveConsoleTab('result');
    setLastExecutionMode('run');
    if (isConsoleCollapsed) setIsConsoleCollapsed(false);

    try {
      const payload = {
        language: selectedLanguage,
        sourceCode: codes[selectedLanguage] || '',
      };

      const result = await apiFetch<RunCodeResponse>(`/api/problems/${problem.slug}/run`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setRunResult(result);
      setSelectedCaseIdx(0);
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'JUDGE0_UNAVAILABLE' || err.status === 503) {
          setErrorCode('JUDGE0_UNAVAILABLE');
          setErrorMessage(err.message || 'Judge0 execution service is currently unavailable. Please try again in a moment.');
        } else if (err.status === 429) {
          setErrorCode('RATE_LIMIT_EXCEEDED');
          setErrorMessage(err.message || 'Rate limit exceeded. Please wait a few seconds before running code again.');
        } else {
          setErrorMessage(err.message || 'An error occurred while executing your code.');
        }
      } else {
        setErrorMessage('Network error: unable to reach the execution service.');
      }
    } finally {
      setIsRunning(false);
    }
  };

  // Submit Code execution against ALL test cases (sample + hidden)
  const handleSubmitCode = async () => {
    if (isRunning || isSubmitting) return;

    if (!currentUser) {
      const nextPath = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${nextPath}`;
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorCode(null);
    setActiveConsoleTab('result');
    setLastExecutionMode('submit');
    if (isConsoleCollapsed) setIsConsoleCollapsed(false);

    try {
      const payload = {
        language: selectedLanguage,
        sourceCode: codes[selectedLanguage] || '',
      };

      const result = await apiFetch<SubmitResponse>(`/api/problems/${problem.slug}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setSubmitResult(result);

      // Refresh submissions in background so the new submission is immediately present
      fetchSubmissions();
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'JUDGE0_UNAVAILABLE' || err.status === 503) {
          setErrorCode('JUDGE0_UNAVAILABLE');
          setErrorMessage(err.message || 'Code execution service is temporarily unavailable. Submission was not recorded. Please try again.');
        } else if (err.status === 429) {
          setErrorCode('RATE_LIMIT_EXCEEDED');
          setErrorMessage(err.message || 'Submit rate limit exceeded. You can submit at most 5 times per minute.');
        } else if (err.status === 409) {
          setErrorCode('SUBMISSION_IN_PROGRESS');
          setErrorMessage(err.message || 'A submission is already running for this problem. Please wait for it to complete.');
        } else {
          setErrorMessage(err.message || 'An error occurred while submitting your code.');
        }
      } else {
        setErrorMessage('Network error: unable to reach the execution service.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Keyboard shortcut Ctrl+Enter or Cmd+Enter to Run Code (Submit NOT bound to shortcut)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRunCode();
      }
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [codes, selectedLanguage, currentUser, isFullscreen, isRunning, isSubmitting]);

  // Dragging logic for Vertical Split (X)
  const handlePointerDownX = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDraggingX(true);
  };

  useEffect(() => {
    if (!isDraggingX) return;

    const onPointerMove = (e: MouseEvent) => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const percentage = (currentX / rect.width) * 100;
      const clamped = Math.min(75, Math.max(25, percentage));
      setSplitX(clamped);
      if (editorRef.current) editorRef.current.layout();
    };

    const onPointerUp = () => {
      setIsDraggingX(false);
      try {
        localStorage.setItem('bugsnip_split_x', splitX.toFixed(2));
      } catch {
        // ignore
      }
      if (editorRef.current) editorRef.current.layout();
    };

    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
    };
  }, [isDraggingX, splitX]);

  // Dragging logic for Horizontal Split (Y)
  const handlePointerDownY = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDraggingY(true);
  };

  useEffect(() => {
    if (!isDraggingY) return;

    const onPointerMove = (e: MouseEvent) => {
      if (!rightPaneRef.current) return;
      const rect = rightPaneRef.current.getBoundingClientRect();
      const currentY = e.clientY - rect.top;
      const percentage = (currentY / rect.height) * 100;
      const clamped = Math.min(85, Math.max(25, percentage));
      setSplitY(clamped);
      if (isConsoleCollapsed) setIsConsoleCollapsed(false);
      if (editorRef.current) editorRef.current.layout();
    };

    const onPointerUp = () => {
      setIsDraggingY(false);
      try {
        localStorage.setItem('bugsnip_split_y', splitY.toFixed(2));
      } catch {
        // ignore
      }
      if (editorRef.current) editorRef.current.layout();
    };

    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
    };
  }, [isDraggingY, isConsoleCollapsed, splitY]);

  // Navigation handlers
  const handlePreviousProblem = () => {
    if (problem.prevSlug) {
      window.location.href = `/problems/${problem.prevSlug}`;
    }
  };

  const handleNextProblem = () => {
    if (problem.nextSlug) {
      window.location.href = `/problems/${problem.nextSlug}`;
    }
  };

  const handleRandomProblem = () => {
    const candidates = allProblems.filter((p) => p.slug !== problem.slug);
    if (candidates.length > 0) {
      const randomItem = candidates[Math.floor(Math.random() * candidates.length)];
      window.location.href = `/problems/${randomItem.slug}`;
    } else if (problem.nextSlug) {
      window.location.href = `/problems/${problem.nextSlug}`;
    } else if (problem.prevSlug) {
      window.location.href = `/problems/${problem.prevSlug}`;
    }
  };

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyCompilerOutput = (text: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCompileCopied(true);
      setTimeout(() => setCompileCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const currentMonacoLang = LANGUAGES.find((l) => l.key === selectedLanguage)?.monacoLang || 'python';

  // Difficulty badge styling
  const difficultyBadgeStyle = (diff: string) => {
    switch (diff?.toUpperCase()) {
      case 'EASY':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'MEDIUM':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'HARD':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/25';
    }
  };

  // Verdict badge styling
  const verdictBadgeStyle = (verdict: string) => {
    switch (verdict?.toUpperCase()) {
      case 'ACCEPTED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'WRONG_ANSWER':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'TIME_LIMIT_EXCEEDED':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'COMPILATION_ERROR':
      case 'RUNTIME_ERROR':
      case 'MEMORY_LIMIT_EXCEEDED':
      case 'INTERNAL_ERROR':
      default:
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    }
  };

  const formatVerdictLabel = (verdict: string) => {
    switch (verdict?.toUpperCase()) {
      case 'ACCEPTED':
        return 'Accepted';
      case 'WRONG_ANSWER':
        return 'Wrong Answer';
      case 'TIME_LIMIT_EXCEEDED':
        return 'Time Limit Exceeded';
      case 'COMPILATION_ERROR':
        return 'Compilation Error';
      case 'RUNTIME_ERROR':
        return 'Runtime Error';
      case 'MEMORY_LIMIT_EXCEEDED':
        return 'Memory Limit Exceeded';
      default:
        return verdict;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none font-sans bg-[#080c14] text-slate-200">
      {/* Toast notification when code is loaded into editor */}
      {codeLoadedToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-2 animate-bounce">
          <Check size={14} />
          <span>Code loaded into editor!</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1. TOP BAR (Problem Toolbar)                                       */}
      {/* =================================================================== */}
      <header className="h-12 shrink-0 px-3 sm:px-4 flex items-center justify-between border-b z-30 transition-colors bg-[#060b17]/90 border-white/10 backdrop-blur-md">
        {/* Left: Homepage Bug Logo Mark, Problem List Link, Navigation Arrows & Random */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Exact Homepage Bugsnip Logo Component */}
          <a
            href="/"
            className="inline-flex items-center gap-2 focus:outline-none select-none group pr-1"
            title="Bugsnip Home"
            aria-label="Bugsnip Home"
          >
            <div className="relative flex items-center justify-center">
              <Bug
                size={22}
                strokeWidth={2}
                className="text-[#FF5722] transition-transform duration-300 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-[#FF5722] blur-md opacity-25 group-hover:opacity-45 transition-opacity pointer-events-none"></div>
            </div>
            <span className="font-bold tracking-tight text-white text-base hidden sm:inline">
              Bugsnip
            </span>
          </a>

          <div className="h-4 w-[1px] bg-white/10 hidden sm:block" />

          {/* Problem List Link */}
          <a
            href="/problems"
            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md transition-colors text-slate-400 hover:text-white hover:bg-white/5"
            title="Return to Problem List"
          >
            <ChevronLeft size={14} />
            <span className="hidden sm:inline">Problem List</span>
          </a>

          {/* Previous / Next Arrows */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePreviousProblem}
              disabled={!problem.prevSlug}
              className={`p-1 rounded transition-colors ${
                problem.prevSlug
                  ? 'text-slate-300 hover:bg-white/10'
                  : 'opacity-30 cursor-not-allowed text-slate-500'
              }`}
              title={problem.prevSlug ? 'Previous Problem' : 'First Problem'}
              aria-label="Previous Problem"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={handleNextProblem}
              disabled={!problem.nextSlug}
              className={`p-1 rounded transition-colors ${
                problem.nextSlug
                  ? 'text-slate-300 hover:bg-white/10'
                  : 'opacity-30 cursor-not-allowed text-slate-500'
              }`}
              title={problem.nextSlug ? 'Next Problem' : 'Last Problem'}
              aria-label="Next Problem"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              onClick={handleRandomProblem}
              className="p-1 rounded transition-colors ml-0.5 text-slate-400 hover:text-white hover:bg-white/5"
              title="Pick Random Problem"
              aria-label="Pick Random Problem"
            >
              <Shuffle size={14} />
            </button>
          </div>
        </div>

        {/* Center: Run & Submit Actions (both matching the homepage orange brand language) */}
        <div className="flex items-center gap-2">
          {/* Run Button (Same orange accent family as homepage 'Log in' button) */}
          <button
            id="run-code-btn"
            type="button"
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="group relative inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#FF5722] hover:bg-[#ff7043] active:translate-y-0 transition-all shadow-[0_2px_8px_rgba(255,87,34,0.25)] hover:shadow-[0_4px_16px_rgba(255,87,34,0.4)] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            title="Run Code (Ctrl + ↵)"
            aria-label="Run Code"
          >
            {isRunning ? (
              <>
                <Loader2 size={13} className="animate-spin text-white" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play size={13} className="fill-current" />
                <span>Run<span className="sr-only"> Code</span></span>
                <span className="hidden md:inline-block text-[10px] opacity-75 font-mono ml-0.5">(Ctrl+↵)</span>
              </>
            )}
          </button>

          {/* Submit Button (Fully working; secondary button in same theme style) */}
          <button
            id="submit-code-btn"
            type="button"
            onClick={handleSubmitCode}
            disabled={isRunning || isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-100 bg-[#0f172a] hover:bg-[#1e293b] border border-white/15 hover:border-[#FF5722]/60 hover:text-[#FF5722] active:translate-y-0 transition-all shadow-sm hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            title="Submit Code (Executes all test cases)"
            aria-label="Submit Code"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} className="animate-spin text-[#FF5722]" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <UploadCloud size={13} />
                <span>Submit</span>
              </>
            )}
          </button>
        </div>

        {/* Right: User Auth State */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <div
              className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#FF5722] to-amber-500 flex items-center justify-center text-xs font-bold text-white shadow"
              title={currentUser.name || currentUser.email}
            >
              {(currentUser.name || currentUser.email || 'U')[0].toUpperCase()}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <a
                href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : `/problems/${problem.slug}`)}`}
                className="px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white rounded-md hover:bg-white/5 transition-colors"
              >
                Log in
              </a>
              <a
                href="/signup"
                className="px-2.5 py-1 text-xs font-semibold text-white bg-[#FF5722] hover:bg-[#ff7043] rounded-md transition-colors shadow-sm"
              >
                Sign up
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Switcher (Visible on small screens < 1024px) */}
      <div className="lg:hidden shrink-0 flex items-center justify-around border-b border-white/10 bg-[#060b17] text-xs">
        <button
          type="button"
          data-mobile-tab="description"
          onClick={() => setActiveMobileTab('description')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-all ${
            activeMobileTab === 'description'
              ? 'border-[#ff5722] text-[#ff5722]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Description
        </button>
        <button
          type="button"
          data-mobile-tab="code"
          onClick={() => setActiveMobileTab('code')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-all ${
            activeMobileTab === 'code'
              ? 'border-[#ff5722] text-[#ff5722]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Code
        </button>
        <button
          type="button"
          data-mobile-tab="console"
          onClick={() => setActiveMobileTab('console')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-all ${
            activeMobileTab === 'console'
              ? 'border-[#ff5722] text-[#ff5722]'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Console
        </button>
      </div>

      {/* =================================================================== */}
      {/* 2. MAIN WORKSPACE AREA (Desktop Split / Mobile Tabs)               */}
      {/* =================================================================== */}
      <div ref={workspaceRef} className="flex-1 min-h-0 flex overflow-hidden p-2 gap-2 relative">
        {/* ----------------------------------------------------------------- */}
        {/* LEFT PANEL: Problem Pane (Description, Constraints, Submissions)   */}
        {/* ----------------------------------------------------------------- */}
        <div
          id="problem-pane"
          style={{ width: `${splitX}%` }}
          className={`flex flex-col rounded-xl border overflow-hidden shadow-lg transition-colors bg-[#0e1628]/95 border-white/10 ${
            activeMobileTab !== 'description' ? 'hidden lg:flex' : 'flex w-full'
          }`}
        >
          {/* Tab Strip: Description (Active), Solutions (Disabled), Submissions (Active) */}
          <div className="h-9 shrink-0 flex items-center justify-between px-2 border-b select-none bg-[#080d19] border-white/5">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {/* Description Tab */}
              <button
                type="button"
                onClick={() => {
                  setActiveLeftTab('description');
                  setSelectedSubmissionId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeLeftTab === 'description'
                    ? 'bg-[#FF5722]/15 text-[#FF5722] border border-[#FF5722]/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText size={13} />
                <span>Description</span>
              </button>

              {/* Solutions Tab (Disabled: Coming soon) */}
              <div className="relative group/tab">
                <button
                  type="button"
                  disabled
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md text-slate-500 opacity-50 cursor-not-allowed"
                >
                  <Users size={13} />
                  <span>Solutions</span>
                </button>
                <div className="absolute top-full left-0 mt-1 hidden group-hover/tab:block px-2 py-0.5 rounded bg-black/90 text-white text-[10px] font-mono whitespace-nowrap z-50">
                  Coming soon
                </div>
              </div>

              {/* Submissions Tab (Enabled) */}
              <button
                type="button"
                onClick={() => {
                  setActiveLeftTab('submissions');
                  setSelectedSubmissionId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeLeftTab === 'submissions'
                    ? 'bg-[#FF5722]/15 text-[#FF5722] border border-[#FF5722]/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History size={13} />
                <span>Submissions</span>
                {submissionsList.length > 0 && (
                  <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-slate-300">
                    {submissionsList.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* TAB 1: DESCRIPTION VIEW */}
          {activeLeftTab === 'description' && (
            <>
              {/* Problem Content Area (Scrollable with slim scrollbar) */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 slim-scrollbar">
                {/* Title & Chips */}
                <div className="mb-4">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight mb-2.5 text-white">
                    {problem.problemNumber ? `${problem.problemNumber}. ` : ''}
                    {problem.title}
                  </h1>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${difficultyBadgeStyle(problem.difficulty)}`}>
                      {problem.difficulty}
                    </span>

                    {problem.tags &&
                      problem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] px-2.5 py-0.5 rounded-full border transition-colors bg-white/5 text-slate-300 border-white/10"
                        >
                          {tag}
                        </span>
                      ))}
                  </div>
                </div>

                {/* Markdown Problem Description */}
                <div
                  className="problem-markdown-content prose prose-invert prose-sm max-w-none mb-6 text-slate-300"
                  dangerouslySetInnerHTML={{ __html: problem.descriptionHtml || '' }}
                />

                {/* Constraints Block */}
                {problem.constraintsText && (
                  <div className="p-4 rounded-xl border mt-4 bg-[#080d19]/80 border-white/10">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      </svg>
                      Constraints
                    </h3>
                    <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-300">
                      {problem.constraintsText}
                    </pre>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Bar */}
              <div className="h-10 shrink-0 px-4 border-t flex items-center justify-between text-xs transition-colors bg-[#080d19] border-white/5 text-slate-400">
                <div className="flex items-center gap-3 text-[11px]">
                  <span>Time: {problem.timeLimitMs}ms</span>
                  <span>•</span>
                  <span>Memory: {Math.round(problem.memoryLimitKb / 1024)}MB</span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded transition-colors cursor-pointer ${
                    linkCopied ? 'text-emerald-400 bg-emerald-500/10' : 'hover:bg-white/10 text-slate-300'
                  }`}
                  title="Copy link to problem"
                >
                  {linkCopied ? <Check size={12} /> : <Copy size={12} />}
                  <span>{linkCopied ? 'Link Copied!' : 'Share Link'}</span>
                </button>
              </div>
            </>
          )}

          {/* TAB 2: SUBMISSIONS VIEW */}
          {activeLeftTab === 'submissions' && (
            <div className="flex-1 overflow-y-auto p-4 slim-scrollbar flex flex-col">
              {!currentUser ? (
                /* Unauthenticated View */
                <div className="flex flex-col items-center justify-center my-auto p-6 text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#FF5722]/10 border border-[#FF5722]/20 text-[#FF5722] flex items-center justify-center mb-3">
                    <LogIn size={20} />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">Sign in to view submissions</h3>
                  <p className="text-xs text-slate-400 max-w-xs mb-4">
                    Your past submissions and solutions for this problem are stored securely in your account.
                  </p>
                  <a
                    href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : `/problems/${problem.slug}`)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#ff7043] text-white text-xs font-semibold transition-all shadow-md"
                  >
                    Log In / Sign Up
                  </a>
                </div>
              ) : selectedSubmissionId ? (
                /* Single Submission Detail View */
                <div className="flex flex-col h-full space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionId(null)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <ArrowLeft size={14} />
                      <span>Back to all submissions</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLoadSubmissionIntoEditor}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#FF5722] hover:bg-[#ff7043] text-white transition-all shadow cursor-pointer"
                      title="Load this code into the active editor"
                    >
                      <Download size={12} />
                      <span>Load into editor</span>
                    </button>
                  </div>

                  {loadingDetail || !submissionDetail ? (
                    <div className="flex items-center justify-center py-12 text-slate-400 text-xs gap-2">
                      <Loader2 size={16} className="animate-spin text-[#FF5722]" />
                      <span>Loading submission detail...</span>
                    </div>
                  ) : (
                    <div className="space-y-3 flex-1 flex flex-col">
                      {/* Meta header */}
                      <div className="flex items-center justify-between flex-wrap gap-2 bg-[#080d19] p-3 rounded-xl border border-white/5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${verdictBadgeStyle(
                              submissionDetail.verdict
                            )}`}
                          >
                            {formatVerdictLabel(submissionDetail.verdict)}
                          </span>
                          <span className="text-xs text-slate-400">
                            ({submissionDetail.passedCount}/{submissionDetail.totalCount} cases passed)
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                          {submissionDetail.runtimeMs != null && (
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              <span>{submissionDetail.runtimeMs} ms</span>
                            </span>
                          )}
                          {submissionDetail.memoryKb != null && (
                            <span className="flex items-center gap-1">
                              <Cpu size={12} />
                              <span>{Math.round(submissionDetail.memoryKb / 1024)} MB</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Error message (if compile or runtime error) */}
                      {submissionDetail.errorMessage && (
                        <div className="p-3 bg-rose-950/20 border border-rose-800/30 rounded-xl">
                          <span className="text-[11px] font-bold text-rose-400 block mb-1">Error Message:</span>
                          <pre className="text-xs text-rose-300 font-mono whitespace-pre-wrap">
                            {submissionDetail.errorMessage}
                          </pre>
                        </div>
                      )}

                      {/* Submitted Source Code Viewer */}
                      <div className="flex-1 flex flex-col min-h-[220px] rounded-xl border border-white/10 overflow-hidden bg-[#1e1e1e]">
                        <div className="h-7 px-3 flex items-center justify-between bg-[#141414] border-b border-white/10 text-[11px] font-mono text-slate-400">
                          <span className="uppercase">{submissionDetail.language}</span>
                          <span>Submitted Code</span>
                        </div>
                        <div className="flex-1">
                          <Editor
                            height="100%"
                            language={
                              LANGUAGES.find((l) => l.key === submissionDetail.language)?.monacoLang || 'python'
                            }
                            value={submissionDetail.sourceCode}
                            options={{
                              readOnly: true,
                              minimap: { enabled: false },
                              stickyScroll: { enabled: false },
                              fontSize: 12,
                              fontFamily: "'JetBrains Mono', monospace",
                              scrollBeyondLastLine: false,
                              lineNumbers: 'on',
                              automaticLayout: true,
                            }}
                            theme="vs-dark"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Submissions Table List */
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1 border-b border-white/5 text-xs text-slate-400">
                    <span className="font-semibold text-slate-300">Your Submissions</span>
                    <button
                      type="button"
                      onClick={fetchSubmissions}
                      disabled={loadingSubmissions}
                      className="text-[11px] text-[#FF5722] hover:underline cursor-pointer"
                    >
                      Refresh
                    </button>
                  </div>

                  {loadingSubmissions ? (
                    <div className="flex items-center justify-center py-12 text-slate-400 text-xs gap-2">
                      <Loader2 size={16} className="animate-spin text-[#FF5722]" />
                      <span>Loading submissions...</span>
                    </div>
                  ) : submissionsList.length === 0 ? (
                    <div className="text-center py-12 text-slate-500 text-xs">
                      <Terminal size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="font-medium text-slate-400">No submissions yet.</p>
                      <p className="text-[11px] mt-1 text-slate-500">
                        Solve this problem and click "Submit" to test your solution against all cases!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {submissionsList.map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => handleViewSubmissionDetail(sub.id)}
                          className="p-3 rounded-xl border border-white/5 bg-[#080d19]/80 hover:bg-[#0c1324] hover:border-[#FF5722]/40 transition-all cursor-pointer flex items-center justify-between group"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${verdictBadgeStyle(
                                  sub.verdict
                                )}`}
                              >
                                {formatVerdictLabel(sub.verdict)}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 uppercase">
                                {sub.language}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Passed {sub.passedCount}/{sub.totalCount} test cases
                            </div>
                          </div>

                          <div className="text-right space-y-1">
                            <div className="text-xs font-mono text-slate-300">
                              {sub.runtimeMs != null ? `${sub.runtimeMs} ms` : '-'}
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-1 justify-end">
                              <Calendar size={10} />
                              <span>{new Date(sub.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* RESIZABLE SPLIT HANDLE (VERTICAL X)                               */}
        {/* ----------------------------------------------------------------- */}
        <div
          onPointerDown={handlePointerDownX}
          onDoubleClick={() => setSplitX(44)}
          className={`hidden lg:flex w-2 -mx-1 shrink-0 z-20 cursor-col-resize items-center justify-center transition-colors group ${
            isDraggingX ? 'bg-[#ff5722]' : 'hover:bg-[#ff5722]/50'
          }`}
          title="Drag to resize panels (Double-click to reset)"
          role="separator"
          aria-orientation="vertical"
        >
          <div className="w-[2px] h-6 rounded-full bg-slate-600 group-hover:bg-white transition-colors" />
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* RIGHT AREA: Code Card (Top) + Split (Y) + Console Card (Bottom)    */}
        {/* ----------------------------------------------------------------- */}
        <div
          ref={rightPaneRef}
          style={{ width: `${100 - splitX}%` }}
          className={`flex-1 min-w-0 flex flex-col h-full overflow-hidden ${
            activeMobileTab === 'description' ? 'hidden lg:flex' : 'flex w-full'
          } ${isFullscreen ? 'fixed inset-0 z-50 p-2 bg-[#080c14]' : ''}`}
        >
          {/* --------------------------------------------------------------- */}
          {/* 3. CODE CARD                                                    */}
          {/* --------------------------------------------------------------- */}
          <div
            id="code-card"
            style={{
              height: isFullscreen
                ? '100%'
                : isConsoleCollapsed
                ? 'calc(100% - 36px)'
                : `${splitY}%`,
            }}
            className={`flex flex-col rounded-xl border overflow-hidden shadow-lg transition-colors bg-[#0e1628]/95 border-white/10 ${
              activeMobileTab === 'console' && !isFullscreen ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Code Card Toolbar */}
            <div className="h-9 shrink-0 px-3 flex items-center justify-between border-b select-none bg-[#080d19] border-white/5">
              {/* Left: Code Label & Language Selector */}
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Code2 size={14} className="text-[#ff5722]" />
                  <span className="hidden sm:inline">Code</span>
                </span>

                <div className="h-3.5 w-[1px] bg-white/10 mx-1 hidden sm:block" />

                <select
                  id="language-select"
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  disabled={isRunning || isSubmitting}
                  className="text-xs font-medium rounded px-2 py-0.5 border cursor-pointer focus:outline-none focus:border-[#ff5722] transition-colors bg-[#0f172a] text-slate-200 border-white/15"
                  aria-label="Select programming language"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.key} value={lang.key}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Right: Format, Reset, Fullscreen Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleFormatCode}
                  className="p-1.5 rounded transition-colors text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Format code (Monaco Formatter)"
                  aria-label="Format code"
                >
                  <AlignLeft size={13} />
                </button>

                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="p-1.5 rounded transition-colors text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Reset to starter code"
                  aria-label="Reset to starter code"
                >
                  <RotateCcw size={13} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-1.5 rounded transition-colors text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
                  aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                >
                  {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                </button>
              </div>
            </div>

            {/* Monaco Editor Component */}
            <div className="flex-1 min-h-[160px] relative bg-[#1e1e1e]">
              <Editor
                height="100%"
                language={currentMonacoLang}
                value={codes[selectedLanguage] || ''}
                onChange={handleCodeChange}
                onMount={handleEditorDidMount}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  stickyScroll: { enabled: false }, // Sticky scroll disabled per Item 5
                  automaticLayout: true,
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  scrollBeyondLastLine: false,
                  lineNumbers: 'on',
                  padding: { top: 12, bottom: 12 },
                  tabSize: 4,
                  wordWrap: 'on',
                }}
                loading={
                  <div className="flex items-center justify-center h-full text-slate-400 text-xs gap-2">
                    <Loader2 size={16} className="animate-spin text-[#ff5722]" />
                    <span>Loading Monaco Editor...</span>
                  </div>
                }
              />
            </div>

            {/* Footer Status Bar: Autosave & Cursor Ln/Col */}
            <div className="h-6 shrink-0 px-3 border-t flex items-center justify-between text-[11px] font-mono select-none bg-[#080d19] border-white/5 text-slate-500">
              <div className="flex items-center gap-1.5">
                {saveStatus === 'saving' ? (
                  <span className="flex items-center gap-1 text-amber-400">
                    <Loader2 size={10} className="animate-spin" />
                    <span>Saving...</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-400/90">
                    <Check size={10} />
                    <span>Saved</span>
                  </span>
                )}
              </div>

              <div>
                <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------- */}
          {/* RESIZABLE SPLIT HANDLE (HORIZONTAL Y)                           */}
          {/* --------------------------------------------------------------- */}
          {!isFullscreen && (
            <div
              onPointerDown={handlePointerDownY}
              onDoubleClick={() => setSplitY(64)}
              className={`hidden lg:flex h-2 -my-1 shrink-0 z-20 cursor-row-resize items-center justify-center transition-colors group ${
                isDraggingY ? 'bg-[#ff5722]' : 'hover:bg-[#ff5722]/50'
              }`}
              title="Drag to resize console (Double-click to reset)"
              role="separator"
              aria-orientation="horizontal"
            >
              <div className="h-[2px] w-8 rounded-full bg-slate-600 group-hover:bg-white transition-colors" />
            </div>
          )}

          {/* --------------------------------------------------------------- */}
          {/* 4. CONSOLE CARD (Testcase & Test Results)                       */}
          {/* --------------------------------------------------------------- */}
          {!isFullscreen && (
            <div
              id="console-card"
              style={{
                height: isConsoleCollapsed
                  ? '36px'
                  : `calc(${100 - splitY}% - 8px)`,
              }}
              className={`flex flex-col rounded-xl border overflow-hidden shadow-lg transition-all bg-[#0e1628]/95 border-white/10 ${
                activeMobileTab === 'code' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {/* Console Tab Strip & Collapse Toggle */}
              <div className="h-9 shrink-0 px-2 flex items-center justify-between border-b select-none bg-[#080d19] border-white/5">
                <div className="flex items-center gap-1">
                  {/* Testcase Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConsoleTab('testcase');
                      if (isConsoleCollapsed) setIsConsoleCollapsed(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeConsoleTab === 'testcase'
                        ? 'bg-white/10 text-white border border-white/15'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Terminal size={13} />
                    <span>Testcase</span>
                  </button>

                  {/* Test Result Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConsoleTab('result');
                      if (isConsoleCollapsed) setIsConsoleCollapsed(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeConsoleTab === 'result'
                        ? 'bg-white/10 text-white border border-white/15'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lastExecutionMode === 'submit' && submitResult ? (
                      submitResult.verdict === 'ACCEPTED' ? (
                        <CheckCircle2 size={13} className="text-emerald-400" />
                      ) : (
                        <XCircle size={13} className="text-rose-400" />
                      )
                    ) : runResult ? (
                      runResult.allPassed ? (
                        <CheckCircle2 size={13} className="text-emerald-400" />
                      ) : (
                        <XCircle size={13} className="text-rose-400" />
                      )
                    ) : (
                      <CheckCircle2 size={13} />
                    )}
                    <span>{lastExecutionMode === 'submit' ? 'Submit Result' : 'Test Result'}</span>
                  </button>
                </div>

                {/* Right: Collapse/Expand Chevron */}
                <button
                  type="button"
                  onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                  className="p-1 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title={isConsoleCollapsed ? 'Expand Console' : 'Collapse Console'}
                  aria-label="Toggle Console collapse"
                >
                  {isConsoleCollapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              </div>

              {/* Console Body Area */}
              {!isConsoleCollapsed && (
                <div className="flex-1 overflow-y-auto p-4 slim-scrollbar font-mono text-xs">
                  {/* TAB 1: TESTCASE TAB */}
                  {activeConsoleTab === 'testcase' && (
                    <div className="space-y-3">
                      {/* Case Chips */}
                      <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                        {problem.sampleTestCases.map((tc, idx) => (
                          <button
                            key={tc.id || idx}
                            type="button"
                            onClick={() => setSelectedCaseIdx(idx)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                              selectedCaseIdx === idx
                                ? 'bg-white/15 text-white border border-white/20 font-semibold'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                            }`}
                          >
                            <span>Case {idx + 1}</span>
                          </button>
                        ))}
                      </div>

                      {/* Active Case Input Display */}
                      {problem.sampleTestCases[selectedCaseIdx] && (
                        <div className="flex flex-col gap-2">
                          <span className="text-[11px] font-semibold text-slate-400 font-sans">Sample Input:</span>
                          <pre className="p-3 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-[#080d19] border-white/10 text-slate-200">
                            {problem.sampleTestCases[selectedCaseIdx].input}
                          </pre>

                          <span className="text-[11px] font-semibold text-slate-400 font-sans mt-1">Expected Output:</span>
                          <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-emerald-950/20 border-emerald-500/20 text-emerald-300">
                            {problem.sampleTestCases[selectedCaseIdx].expectedOutput}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: TEST RESULT TAB */}
                  {activeConsoleTab === 'result' && (
                    <div>
                      {/* Running or Submitting Spinner State */}
                      {(isRunning || isSubmitting) && (
                        <div className="flex flex-col items-center justify-center py-8 text-slate-400 gap-2 font-sans">
                          <Loader2 size={24} className="animate-spin text-[#ff5722]" />
                          <span className="text-xs">
                            {isSubmitting
                              ? 'Running solution against ALL test cases (sample & hidden)...'
                              : 'Executing solution against sample cases...'}
                          </span>
                        </div>
                      )}

                      {/* Initial Empty State */}
                      {!isRunning && !isSubmitting && !runResult && !submitResult && !errorMessage && (
                        <div className="flex flex-col items-center justify-center py-8 text-slate-500 font-sans text-center">
                          <Terminal size={28} className="mb-2 opacity-50" />
                          <p className="text-xs font-medium">You must run or submit your code first.</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Click "Run" for sample cases, or "Submit" to test all test cases.
                          </p>
                        </div>
                      )}

                      {/* Error or Unavailable Banner */}
                      {!isRunning && !isSubmitting && errorMessage && (
                        <div
                          className={`p-3 rounded-lg border font-sans mb-3 ${
                            errorCode === 'JUDGE0_UNAVAILABLE'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs mb-1">
                            <AlertTriangle size={15} />
                            <span>{errorCode === 'JUDGE0_UNAVAILABLE' ? 'Judge0 Service Unavailable' : 'Execution Notice'}</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{errorMessage}</p>
                        </div>
                      )}

                      {/* SUBMIT RESULT VIEW (when Submit was clicked) */}
                      {!isSubmitting && lastExecutionMode === 'submit' && submitResult && (
                        <div className="flex flex-col gap-3">
                          {/* Overall Submit Status Banner */}
                          <div className="flex items-center justify-between font-sans flex-wrap gap-2 pb-2 border-b border-white/10">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-lg font-bold tracking-tight ${
                                  submitResult.verdict === 'ACCEPTED'
                                    ? 'text-emerald-400'
                                    : submitResult.verdict === 'TIME_LIMIT_EXCEEDED'
                                    ? 'text-amber-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                {formatVerdictLabel(submitResult.verdict)}
                              </span>
                              <span className="text-xs text-slate-400">
                                ({submitResult.passedCount}/{submitResult.totalCount} test cases passed)
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-slate-400 text-xs font-mono">
                              {submitResult.runtimeMs != null && (
                                <span className="flex items-center gap-1">
                                  <Clock size={12} />
                                  <span>{submitResult.runtimeMs} ms</span>
                                </span>
                              )}
                              {submitResult.memoryKb != null && (
                                <span className="flex items-center gap-1">
                                  <Cpu size={12} />
                                  <span>{Math.round(submitResult.memoryKb / 1024)} MB</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Failure detail: hidden case or sample case */}
                          {submitResult.verdict !== 'ACCEPTED' && (
                            <div className="space-y-3 font-sans">
                              {/* If failed on a hidden test case */}
                              {submitResult.failedCaseNumber != null && !submitResult.failedCaseIsSample && (
                                <div className="p-3.5 bg-rose-950/20 border border-rose-800/30 rounded-xl">
                                  <div className="flex items-center gap-2 text-rose-400 font-bold text-xs mb-1">
                                    <XCircle size={15} />
                                    <span>Failed on test case {submitResult.failedCaseNumber} (hidden)</span>
                                  </div>
                                  <p className="text-xs text-slate-300 leading-relaxed font-normal">
                                    Your solution passed {submitResult.passedCount} test cases, but failed on hidden test case {submitResult.failedCaseNumber}.
                                    Hidden test case inputs and expected outputs are not shown to protect challenge integrity.
                                  </p>
                                </div>
                              )}

                              {/* If failed on a sample test case */}
                              {submitResult.failedCaseIsSample && submitResult.sampleTestCaseResult && (
                                <div className="space-y-2 font-mono">
                                  <div className="text-xs text-rose-400 font-sans font-semibold">
                                    Failed on Sample Case {submitResult.sampleTestCaseResult.orderIndex + 1}:
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-slate-400 font-sans">Input:</span>
                                    <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-[#080d19] border-white/10 text-slate-200">
                                      {submitResult.sampleTestCaseResult.input}
                                    </pre>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-slate-400 font-sans">Your Output:</span>
                                    <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto border-rose-500/30 text-rose-300 bg-rose-950/15">
                                      {submitResult.sampleTestCaseResult.actualOutput || '(No stdout)'}
                                    </pre>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-slate-400 font-sans">Expected Output:</span>
                                    <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-emerald-950/20 border-emerald-500/20 text-emerald-300">
                                      {submitResult.sampleTestCaseResult.expectedOutput}
                                    </pre>
                                  </div>
                                </div>
                              )}

                              {/* Compiler / Error output */}
                              {submitResult.errorMessage && (
                                <div className="space-y-1 font-mono">
                                  <div className="flex items-center justify-between text-rose-400 font-bold font-sans text-xs">
                                    <span>Error Message:</span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyCompilerOutput(submitResult.errorMessage || '')}
                                      className="text-[11px] px-2 py-0.5 rounded border transition-colors bg-white/5 text-slate-300 border-white/10 cursor-pointer"
                                    >
                                      {compileCopied ? 'Copied' : 'Copy'}
                                    </button>
                                  </div>
                                  <pre className="p-3 bg-rose-950/20 border border-rose-800/30 rounded-lg text-rose-300 overflow-x-auto whitespace-pre-wrap text-[11px] leading-relaxed">
                                    {submitResult.errorMessage}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}

                          {submitResult.verdict === 'ACCEPTED' && (
                            <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-center font-sans space-y-1">
                              <CheckCircle2 size={32} className="mx-auto text-emerald-400 mb-1" />
                              <h4 className="text-sm font-bold text-emerald-300">Success! All Test Cases Passed</h4>
                              <p className="text-xs text-slate-400">
                                Your solution has been saved to your submission history.
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* RUN RESULT VIEW (when Run was clicked) */}
                      {!isRunning && lastExecutionMode === 'run' && runResult && (
                        <div>
                          {/* Compilation Error Output */}
                          {runResult.compileOutput ? (
                            <div className="flex flex-col gap-2">
                              <div className="flex items-center justify-between text-rose-400 font-bold font-sans text-xs">
                                <span className="flex items-center gap-1.5">
                                  <XCircle size={14} />
                                  <span>Compilation Error</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCompilerOutput(runResult.compileOutput || '')}
                                  className="text-[11px] px-2 py-0.5 rounded border transition-colors bg-white/5 text-slate-300 border-white/10 cursor-pointer"
                                >
                                  {compileCopied ? 'Copied' : 'Copy Message'}
                                </button>
                              </div>
                              <span className="text-[11px] font-semibold text-slate-400 font-sans">Compiler Output:</span>
                              <pre className="p-3 bg-rose-950/20 border border-rose-800/30 rounded-lg text-rose-300 overflow-x-auto whitespace-pre-wrap text-[11px] leading-relaxed">
                                {runResult.compileOutput}
                              </pre>
                            </div>
                          ) : (
                            /* Test Cases Results Detail */
                            <div className="flex flex-col gap-3">
                              {/* Overall Status Banner */}
                              <div className="flex items-center justify-between font-sans flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-base font-bold tracking-tight ${
                                      runResult.allPassed
                                        ? 'text-emerald-400'
                                        : runResult.status === 'Time Limit Exceeded'
                                        ? 'text-amber-400'
                                        : 'text-rose-400'
                                    }`}
                                  >
                                    {runResult.status} ({runResult.totalPassed}/{runResult.totalCases} passed)
                                  </span>
                                </div>

                                {runResult.testCases[selectedCaseIdx] && (
                                  <div className="flex items-center gap-3 text-slate-400 text-xs font-mono">
                                    {runResult.testCases[selectedCaseIdx].time && (
                                      <span className="flex items-center gap-1">
                                        <Clock size={12} />
                                        <span>{runResult.testCases[selectedCaseIdx].time}</span>
                                      </span>
                                    )}
                                    {runResult.testCases[selectedCaseIdx].memory && (
                                      <span className="flex items-center gap-1">
                                        <Cpu size={12} />
                                        <span>{runResult.testCases[selectedCaseIdx].memory}</span>
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Case Selection Chips */}
                              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                                {runResult.testCases.map((tc, idx) => (
                                  <button
                                    key={tc.testCaseId || idx}
                                    type="button"
                                    onClick={() => setSelectedCaseIdx(idx)}
                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                                      selectedCaseIdx === idx
                                        ? 'bg-white/10 text-white border border-white/20 font-semibold'
                                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        tc.passed
                                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
                                          : 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.7)]'
                                      }`}
                                    />
                                    <span>Case {idx + 1}</span>
                                  </button>
                                ))}
                              </div>

                              {/* Selected Case Outputs */}
                              {runResult.testCases[selectedCaseIdx] && (
                                <div className="flex flex-col gap-2">
                                  {/* Input */}
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Input:</span>
                                    <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-[#080d19] border-white/10 text-slate-200">
                                      {runResult.testCases[selectedCaseIdx].input}
                                    </pre>
                                  </div>

                                  {/* Your Output */}
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Your Output:</span>
                                    <pre
                                      className={`p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto ${
                                        runResult.testCases[selectedCaseIdx].passed
                                          ? 'border-emerald-500/30 text-emerald-300 bg-emerald-950/15'
                                          : 'border-rose-500/30 text-rose-300 bg-rose-950/15'
                                      }`}
                                    >
                                      {runResult.testCases[selectedCaseIdx].actualOutput || '(No stdout)'}
                                    </pre>
                                  </div>

                                  {/* Expected Output */}
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Expected Output:</span>
                                    <pre className="p-2.5 rounded-lg border text-xs whitespace-pre overflow-x-auto bg-emerald-950/20 border-emerald-500/20 text-emerald-300">
                                      {runResult.testCases[selectedCaseIdx].expectedOutput}
                                    </pre>
                                  </div>

                                  {/* Standard Error (if any) */}
                                  {runResult.testCases[selectedCaseIdx].stderr && (
                                    <div className="flex flex-col gap-1 mt-1">
                                      <span className="text-[11px] font-semibold text-rose-400 font-sans">Standard Error:</span>
                                      <pre className="p-2.5 bg-rose-950/20 border border-rose-800/30 rounded-lg text-rose-300 whitespace-pre-wrap text-[11px]">
                                        {runResult.testCases[selectedCaseIdx].stderr}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reset Confirmation Dialog Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="max-w-md w-full bg-[#0e1628] border border-white/10 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-2">Reset Starter Code?</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Are you sure you want to revert your code to the original starter template? All of your unsaved edits in{' '}
              <strong className="text-white">
                {LANGUAGES.find((l) => l.key === selectedLanguage)?.label}
              </strong>{' '}
              will be discarded.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetStarterCode}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-500 transition-colors shadow-md cursor-pointer"
              >
                Reset Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
