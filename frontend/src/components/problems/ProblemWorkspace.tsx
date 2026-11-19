import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { apiFetch, ApiError } from '../../lib/api';
import {
  getMySettings,
  loadEditorPreferencesLocally,
  saveEditorPreferencesLocally,
  settingsToFormValues,
  type SettingsFormValues,
} from '../../lib/settings';
import {
  getInitialAuthState,
  resolveAuthState,
  subscribeAuthState,
  type AuthSnapshot,
  type User,
} from '../../lib/auth';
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
  Shield,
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

type SplitAxis = 'x' | 'y';

const SPLIT_AXES: Record<
  SplitAxis,
  {
    storageKey: string;
    defaultPct: number;
    minPct: number;
    maxPct: number;
    cursor: 'col-resize' | 'row-resize';
    orientation: 'vertical' | 'horizontal';
    ariaLabel: string;
    decreaseKey: string;
    increaseKey: string;
  }
> = {
  x: {
    storageKey: 'bugsnip_split_x',
    defaultPct: 44,
    minPct: 25,
    maxPct: 75,
    cursor: 'col-resize',
    orientation: 'vertical',
    ariaLabel: 'Resize problem and code panels',
    decreaseKey: 'ArrowLeft',
    increaseKey: 'ArrowRight',
  },
  y: {
    storageKey: 'bugsnip_split_y',
    defaultPct: 64,
    minPct: 25,
    maxPct: 85,
    cursor: 'row-resize',
    orientation: 'horizontal',
    ariaLabel: 'Resize code and console panels',
    decreaseKey: 'ArrowUp',
    increaseKey: 'ArrowDown',
  },
};

const RESIZE_STEP_NORMAL = 2;
const RESIZE_STEP_LARGE = 10;
const CONTEXT_MENU_SUPPRESS_MS = 200;
const HANDLE_TOOLTIP_TEXT = 'Hold right-click and drag to resize (double-click to reset)';

function clampSplit(axis: SplitAxis, value: number): number {
  const { minPct, maxPct } = SPLIT_AXES[axis];
  return Math.min(maxPct, Math.max(minPct, value));
}

function loadSavedSplit(axis: SplitAxis): number {
  const { storageKey, defaultPct } = SPLIT_AXES[axis];
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (Number.isFinite(parsed)) {
        return clampSplit(axis, parsed);
      }
    }
  } catch {
    // ignore storage read errors
  }
  return defaultPct;
}

function saveSplit(axis: SplitAxis, value: number): void {
  const { storageKey } = SPLIT_AXES[axis];
  try {
    localStorage.setItem(storageKey, clampSplit(axis, value).toFixed(2));
  } catch {
    // ignore storage write errors
  }
}

interface SplitHandleProps {
  axis: SplitAxis;
  value: number;
  isDraggingAxis: boolean;
  isAnyDragging: boolean;
  isHovered: boolean;
  tooltipSideClass: string;
  onPointerDown: (axis: SplitAxis, e: React.PointerEvent<HTMLDivElement>) => void;
  onLostPointerCapture: (axis: SplitAxis, e: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: (axis: SplitAxis) => void;
  onKeyDown: (axis: SplitAxis, e: React.KeyboardEvent<HTMLDivElement>) => void;
  onHoverChange: (axis: SplitAxis, hovered: boolean) => void;
}

/** Accessible, pointer-captured splitter handle shared across vertical and horizontal splits. */
const SplitHandle: React.FC<SplitHandleProps> = ({
  axis,
  value,
  isDraggingAxis,
  isAnyDragging,
  isHovered,
  tooltipSideClass,
  onPointerDown,
  onLostPointerCapture,
  onDoubleClick,
  onKeyDown,
  onHoverChange,
}) => {
  const cfg = SPLIT_AXES[axis];
  const isVertical = axis === 'x';

  return (
    <div
      id={isVertical ? 'vertical-split-handle' : 'horizontal-split-handle'}
      tabIndex={0}
      role="separator"
      aria-orientation={cfg.orientation}
      aria-label={cfg.ariaLabel}
      aria-valuemin={cfg.minPct}
      aria-valuemax={cfg.maxPct}
      aria-valuenow={Math.round(value)}
      data-dragging={isDraggingAxis ? 'true' : 'false'}
      onPointerDown={(e) => onPointerDown(axis, e)}
      onLostPointerCapture={(e) => onLostPointerCapture(axis, e)}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch' && !isAnyDragging) {
          onHoverChange(axis, true);
        }
      }}
      onPointerLeave={() => onHoverChange(axis, false)}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDoubleClick={() => onDoubleClick(axis)}
      onKeyDown={(e) => onKeyDown(axis, e)}
      className={`relative hidden lg:flex shrink-0 z-20 items-center justify-center transition-colors group focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)] ${
        isVertical ? 'w-2 -mx-1 cursor-col-resize' : 'h-2 -my-1 cursor-row-resize'
      } ${isDraggingAxis ? 'bg-[var(--color-border-strong)]' : 'hover:bg-[var(--color-surface-hover)]'}`}
    >
      <div
        className={`rounded-full transition-colors ${
          isVertical ? 'w-[2px] h-6' : 'h-[2px] w-8'
        } ${isDraggingAxis ? 'bg-[var(--color-text)]' : 'bg-[var(--color-border-strong)] group-hover:bg-[var(--color-text)]'}`}
      />
      {isHovered && !isAnyDragging && (
        <div
          role="tooltip"
          data-testid={isVertical ? 'vertical-split-tooltip' : 'horizontal-split-tooltip'}
          className={`pointer-events-none select-none absolute ${tooltipSideClass} w-max max-w-[220px] px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border-strong)] text-[11px] leading-snug text-center text-[var(--color-text)] z-30`}
        >
          {HANDLE_TOOLTIP_TEXT}
        </div>
      )}
    </div>
  );
};

export const ProblemWorkspace: React.FC<ProblemWorkspaceProps> = ({ problem, allProblems = [] }) => {
  // Left pane active tab
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'submissions'>('description');

  // Selected language and code store - initialized with saved user preference if available
  const [editorPrefs, setEditorPrefs] = useState<SettingsFormValues | null>(() => loadEditorPreferencesLocally());
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    const saved = loadEditorPreferencesLocally();
    if (saved?.preferredLanguage && LANGUAGES.some((l) => l.key === saved.preferredLanguage)) {
      return saved.preferredLanguage;
    }
    return 'python';
  });

  useEffect(() => {
    if (!editorPrefs) {
      void getMySettings()
        .then((s) => {
          const prefs = settingsToFormValues(s);
          setEditorPrefs(prefs);
          saveEditorPreferencesLocally(prefs);
          setSelectedLanguage((current) => {
            if (current === 'python' && prefs.preferredLanguage && LANGUAGES.some((l) => l.key === prefs.preferredLanguage)) {
              return prefs.preferredLanguage;
            }
            return current;
          });
        })
        .catch(() => {
          // Ignore if unauthenticated or network error
        });
    }
  }, [editorPrefs]);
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
  const [splitX, setSplitX] = useState<number>(() => loadSavedSplit('x'));
  const [splitY, setSplitY] = useState<number>(() => loadSavedSplit('y'));

  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState<boolean>(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'description' | 'code' | 'console'>('code');

  // Dragging & hover states (shared between vertical X and horizontal Y handles)
  const [activeDragAxis, setActiveDragAxis] = useState<SplitAxis | null>(null);
  const [hoveredHandle, setHoveredHandle] = useState<SplitAxis | null>(null);
  const isDraggingX = activeDragAxis === 'x';
  const isDraggingY = activeDragAxis === 'y';
  const isDragging = activeDragAxis !== null;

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

  // User auth state (single source of truth: immediate non-sensitive hint + verified session)
  const [authState, setAuthState] = useState<AuthSnapshot>(() => getInitialAuthState());
  const currentUser: User | null = authState.verified ? authState.verifiedUser : null;
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [compileCopied, setCompileCopied] = useState<boolean>(false);

  const editorRef = useRef<any>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<any>(null);
  const splitXRef = useRef<number>(splitX);
  const splitYRef = useRef<number>(splitY);
  const dragSessionRef = useRef<{
    axis: SplitAxis;
    pointerId: number;
    button: number;
    handleEl: HTMLElement;
    prevBodyUserSelect: string;
    prevBodyWebkitUserSelect: string;
    prevBodyCursor: string;
  } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pendingPointerPosRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const contextMenuTimerRef = useRef<number | null>(null);
  const contextMenuListenerActiveRef = useRef<boolean>(false);
  const dragListenersRef = useRef<{
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    onPointerCancel: (e: PointerEvent) => void;
    onWindowBlur: () => void;
    onVisibilityChange: () => void;
    onPageHide: () => void;
    onKeyDown: (e: KeyboardEvent) => void;
  } | null>(null);

  // Check & subscribe to shared user session
  useEffect(() => {
    const unsubscribe = subscribeAuthState((snapshot) => {
      setAuthState(snapshot);
    });
    void resolveAuthState();
    return unsubscribe;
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

  const ensureVerifiedUser = async (): Promise<User | null> => {
    if (currentUser) return currentUser;
    if (authState.status === 'anonymous') {
      const nextPath = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${nextPath}`;
      return null;
    }
    const resolved = await resolveAuthState();
    if (!resolved) {
      const nextPath = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${nextPath}`;
      return null;
    }
    return resolved;
  };

  // Run Code execution against sample test cases
  const handleRunCode = async () => {
    if (isRunning || isSubmitting) return;

    if (!(await ensureVerifiedUser())) {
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

    if (!(await ensureVerifiedUser())) {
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

  const setAxisSplit = useCallback((axis: SplitAxis, value: number) => {
    const clamped = clampSplit(axis, value);
    if (axis === 'x') {
      splitXRef.current = clamped;
      setSplitX(clamped);
    } else {
      splitYRef.current = clamped;
      setSplitY(clamped);
      setIsConsoleCollapsed((prev) => (prev ? false : prev));
    }
    return clamped;
  }, []);

  const applySplitFromClientPos = useCallback(
    (axis: SplitAxis, clientX: number, clientY: number) => {
      const container = axis === 'x' ? workspaceRef.current : rightPaneRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const total = axis === 'x' ? rect.width : rect.height;
      if (total <= 0) return;
      const offset = axis === 'x' ? clientX - rect.left : clientY - rect.top;
      setAxisSplit(axis, (offset / total) * 100);
    },
    [setAxisSplit]
  );

  const handleWindowContextMenuCapture = useCallback((e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const removeWindowContextMenuListener = useCallback(() => {
    if (contextMenuListenerActiveRef.current) {
      window.removeEventListener('contextmenu', handleWindowContextMenuCapture, { capture: true });
      contextMenuListenerActiveRef.current = false;
    }
  }, [handleWindowContextMenuCapture]);

  const detachDragListeners = useCallback(() => {
    const listeners = dragListenersRef.current;
    if (!listeners) return;
    dragListenersRef.current = null;
    window.removeEventListener('pointermove', listeners.onPointerMove);
    window.removeEventListener('pointerup', listeners.onPointerUp);
    window.removeEventListener('pointercancel', listeners.onPointerCancel);
    window.removeEventListener('blur', listeners.onWindowBlur);
    document.removeEventListener('visibilitychange', listeners.onVisibilityChange);
    window.removeEventListener('pagehide', listeners.onPageHide);
    window.removeEventListener('keydown', listeners.onKeyDown, true);
  }, []);

  const endDrag = useCallback(
    (flushPending: boolean = true) => {
      const session = dragSessionRef.current;
      if (!session) return;

      // Clear session upfront so concurrent end signals (pointerup + lostpointercapture) are idempotent
      dragSessionRef.current = null;

      try {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }

        if (flushPending && pendingPointerPosRef.current) {
          applySplitFromClientPos(
            session.axis,
            pendingPointerPosRef.current.clientX,
            pendingPointerPosRef.current.clientY
          );
        }
        pendingPointerPosRef.current = null;

        const finalValue = session.axis === 'x' ? splitXRef.current : splitYRef.current;
        saveSplit(session.axis, finalValue);
      } finally {
        detachDragListeners();
        setActiveDragAxis(null);

        try {
          if (session.handleEl.hasPointerCapture?.(session.pointerId)) {
            session.handleEl.releasePointerCapture(session.pointerId);
          }
        } catch {
          // ignore if capture was already released or handle detached
        }

        document.body.style.userSelect = session.prevBodyUserSelect;
        (document.body.style as any).webkitUserSelect = session.prevBodyWebkitUserSelect;
        document.body.style.cursor = session.prevBodyCursor;

        if (contextMenuTimerRef.current !== null) {
          window.clearTimeout(contextMenuTimerRef.current);
          contextMenuTimerRef.current = null;
        }

        // On Windows, contextmenu fires on right-button mouseup after pointer may have left the handle
        if (session.button === 2) {
          contextMenuTimerRef.current = window.setTimeout(() => {
            contextMenuTimerRef.current = null;
            removeWindowContextMenuListener();
          }, CONTEXT_MENU_SUPPRESS_MS);
        } else {
          removeWindowContextMenuListener();
        }

        requestAnimationFrame(() => {
          try {
            editorRef.current?.layout();
          } catch {
            // ignore layout errors
          }
        });
      }
    },
    [applySplitFromClientPos, detachDragListeners, removeWindowContextMenuListener]
  );

  const attachDragListeners = useCallback(() => {
    detachDragListeners();

    const onPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      if (e.isTrusted && e.pointerType === 'mouse' && e.buttons === 0) {
        endDrag(false);
        return;
      }

      pendingPointerPosRef.current = { clientX: e.clientX, clientY: e.clientY };

      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          const currentSession = dragSessionRef.current;
          const pos = pendingPointerPosRef.current;
          if (!currentSession || !pos) return;
          pendingPointerPosRef.current = null;
          try {
            applySplitFromClientPos(currentSession.axis, pos.clientX, pos.clientY);
          } catch {
            endDrag(false);
          }
        });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      endDrag(true);
    };

    const onPointerCancel = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      endDrag(false);
    };

    const onWindowBlur = () => {
      endDrag(false);
    };

    const onVisibilityChange = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        endDrag(false);
      }
    };

    const onPageHide = () => {
      endDrag(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        endDrag(false);
      }
    };

    dragListenersRef.current = {
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onWindowBlur,
      onVisibilityChange,
      onPageHide,
      onKeyDown,
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('keydown', onKeyDown, true);
  }, [applySplitFromClientPos, detachDragListeners, endDrag]);

  const handleSplitPointerDown = useCallback(
    (axis: SplitAxis, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      e.stopPropagation();

      if (dragSessionRef.current) {
        endDrag(false);
      }

      setHoveredHandle(null);

      const handleEl = e.currentTarget;
      const pointerId = e.pointerId;
      const button = e.button;

      const prevBodyUserSelect = document.body.style.userSelect;
      const prevBodyWebkitUserSelect = (document.body.style as any).webkitUserSelect || '';
      const prevBodyCursor = document.body.style.cursor;

      try {
        window.getSelection()?.removeAllRanges();
      } catch {
        // ignore
      }

      dragSessionRef.current = {
        axis,
        pointerId,
        button,
        handleEl,
        prevBodyUserSelect,
        prevBodyWebkitUserSelect,
        prevBodyCursor,
      };

      try {
        document.body.style.userSelect = 'none';
        (document.body.style as any).webkitUserSelect = 'none';
        document.body.style.cursor = SPLIT_AXES[axis].cursor;

        if (contextMenuTimerRef.current !== null) {
          window.clearTimeout(contextMenuTimerRef.current);
          contextMenuTimerRef.current = null;
        }
        if (!contextMenuListenerActiveRef.current) {
          window.addEventListener('contextmenu', handleWindowContextMenuCapture, { capture: true });
          contextMenuListenerActiveRef.current = true;
        }

        setActiveDragAxis(axis);

        try {
          handleEl.setPointerCapture(pointerId);
        } catch {
          // ignore if pointer capture is unavailable (e.g. synthetic events)
        }

        // Attach listeners synchronously so rapid pointerdown -> pointerup never misses cleanup
        attachDragListeners();
      } catch {
        endDrag(false);
      }
    },
    [attachDragListeners, endDrag, handleWindowContextMenuCapture]
  );

  const handleSplitLostPointerCapture = useCallback(
    (axis: SplitAxis, e: React.PointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.axis !== axis || e.pointerId !== session.pointerId) return;
      endDrag(false);
    },
    [endDrag]
  );

  const handleSplitReset = useCallback(
    (axis: SplitAxis) => {
      const defaultPct = setAxisSplit(axis, SPLIT_AXES[axis].defaultPct);
      saveSplit(axis, defaultPct);
    },
    [setAxisSplit]
  );

  const handleSplitKeyDown = useCallback(
    (axis: SplitAxis, e: React.KeyboardEvent<HTMLDivElement>) => {
      const cfg = SPLIT_AXES[axis];
      const current = axis === 'x' ? splitXRef.current : splitYRef.current;
      const step = e.shiftKey ? RESIZE_STEP_LARGE : RESIZE_STEP_NORMAL;

      let target: number | null = null;
      if (e.key === cfg.decreaseKey) {
        target = current - step;
      } else if (e.key === cfg.increaseKey) {
        target = current + step;
      } else if (e.key === 'Home') {
        target = cfg.minPct;
      } else if (e.key === 'End') {
        target = cfg.maxPct;
      }

      if (target !== null) {
        e.preventDefault();
        const clamped = setAxisSplit(axis, target);
        saveSplit(axis, clamped);
      }
    },
    [setAxisSplit]
  );

  const handleSplitHoverChange = useCallback((axis: SplitAxis, hovered: boolean) => {
    setHoveredHandle((prev) => {
      if (hovered) return axis;
      return prev === axis ? null : prev;
    });
  }, []);

  // End any active drag if fullscreen mode activates
  useEffect(() => {
    if (isFullscreen) {
      endDrag(false);
    }
  }, [isFullscreen, endDrag]);

  // Cleanup any active drag state, timers, and window listeners on unmount
  useEffect(() => {
    return () => {
      endDrag(false);
      if (contextMenuTimerRef.current !== null) {
        window.clearTimeout(contextMenuTimerRef.current);
        contextMenuTimerRef.current = null;
      }
      removeWindowContextMenuListener();
    };
  }, [endDrag, removeWindowContextMenuListener]);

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
        return 'bg-[var(--color-diff-easy-bg)] text-[var(--color-diff-easy)] border-[var(--color-diff-easy)]/25';
      case 'MEDIUM':
        return 'bg-[var(--color-diff-medium-bg)] text-[var(--color-diff-medium)] border-[var(--color-diff-medium)]/25';
      case 'HARD':
        return 'bg-[var(--color-diff-hard-bg)] text-[var(--color-diff-hard)] border-[var(--color-diff-hard)]/25';
      default:
        return 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] border-[var(--color-border)]';
    }
  };

  // Verdict badge styling
  const verdictBadgeStyle = (verdict: string) => {
    switch (verdict?.toUpperCase()) {
      case 'ACCEPTED':
        return 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success)]/30';
      case 'WRONG_ANSWER':
        return 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error)]/30';
      case 'TIME_LIMIT_EXCEEDED':
        return 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning)]/30';
      case 'COMPILATION_ERROR':
      case 'RUNTIME_ERROR':
      case 'MEMORY_LIMIT_EXCEEDED':
      case 'INTERNAL_ERROR':
      default:
        return 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error)]/30';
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
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none font-sans bg-[var(--color-canvas)] text-[var(--color-text)]">
      {/* Toast notification when code is loaded into editor */}
      {codeLoadedToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-[var(--radius-card)] bg-[var(--color-success)] text-[var(--color-on-accent)] font-medium text-xs flex items-center gap-2">
          <Check size={14} strokeWidth={1.5} />
          <span>Code loaded into editor!</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1. TOP BAR (Problem Toolbar)                                       */}
      {/* =================================================================== */}
      <header className="h-12 shrink-0 px-3 sm:px-4 flex items-center justify-between sm:grid sm:grid-cols-[1fr_auto_1fr] border-b z-30 transition-colors bg-[var(--color-surface)] border-[var(--color-border)]">
        {/* Left: Homepage Bug Logo Mark, Problem List Link, Navigation Arrows & Random */}
        <div className="flex items-center gap-2 sm:gap-3 sm:justify-self-start">
          {/* Bugsnip Logo Component */}
          <a
            href="/"
            className="inline-flex items-center gap-2 focus:outline-none select-none group pr-1"
            title="Bugsnip Home"
            aria-label="Bugsnip Home"
          >
            <Bug
              size={22}
              strokeWidth={1.75}
              className="text-[var(--color-accent)]"
            />
            <span className="font-semibold tracking-tight text-[var(--color-text)] text-base hidden sm:inline">
              Bugsnip
            </span>
          </a>

          <div className="h-4 w-[1px] bg-[var(--color-border)] hidden sm:block" />

          {/* DSA Course Link */}
          <a
            href="/dashboard/courses/dsa"
            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-[var(--radius-control)] transition-colors text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
            title="Return to DSA Course"
          >
            <ChevronLeft size={14} strokeWidth={1.5} />
            <span className="hidden sm:inline">DSA Course</span>
          </a>

          {/* Previous / Next Arrows */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePreviousProblem}
              disabled={!problem.prevSlug}
              className={`p-1 rounded-[var(--radius-control)] transition-colors ${
                problem.prevSlug
                  ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer'
                  : 'opacity-30 cursor-not-allowed text-[var(--color-text-subtle)]'
              }`}
              title={problem.prevSlug ? 'Previous Problem' : 'First Problem'}
              aria-label="Previous Problem"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={handleNextProblem}
              disabled={!problem.nextSlug}
              className={`p-1 rounded-[var(--radius-control)] transition-colors ${
                problem.nextSlug
                  ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer'
                  : 'opacity-30 cursor-not-allowed text-[var(--color-text-subtle)]'
              }`}
              title={problem.nextSlug ? 'Next Problem' : 'Last Problem'}
              aria-label="Next Problem"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={handleRandomProblem}
              className="p-1 rounded-[var(--radius-control)] transition-colors ml-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
              title="Pick Random Problem"
              aria-label="Pick Random Problem"
            >
              <Shuffle size={14} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Center: Run & Submit Actions */}
        <div className="flex items-center gap-2 sm:justify-self-center">
          {/* Run Button */}
          <button
            id="run-code-btn"
            type="button"
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-on-accent)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Run Code (Ctrl + ↵)"
            aria-label="Run Code"
          >
            {isRunning ? (
              <>
                <Loader2 size={13} strokeWidth={1.5} className="animate-spin text-[var(--color-on-accent)]" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play size={13} strokeWidth={1.5} className="fill-current" />
                <span>Run<span className="sr-only"> Code</span></span>
                <span className="hidden md:inline-block text-[10px] opacity-80 font-mono ml-0.5">(Ctrl+↵)</span>
              </>
            )}
          </button>

          {/* Submit Button */}
          <button
            id="submit-code-btn"
            type="button"
            onClick={handleSubmitCode}
            disabled={isRunning || isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-[var(--radius-control)] text-xs font-medium text-[var(--color-text)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Submit Code (Executes all test cases)"
            aria-label="Submit Code"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <UploadCloud size={13} strokeWidth={1.5} />
                <span>Submit</span>
              </>
            )}
          </button>
        </div>

        {/* Right: User Auth State (3-state: loading skeleton, authenticated avatar, or guest buttons; fixed width prevents CLS) */}
        <div className="flex items-center justify-end gap-2 w-[140px] h-7 shrink-0 sm:justify-self-end">
          {authState.status === 'authenticated' && authState.user ? (
            <div
              id="workspace-user-avatar"
              className="w-7 h-7 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-xs font-semibold text-[var(--color-on-accent)]"
              title={authState.user.name}
            >
              {authState.user.initial}
            </div>
          ) : authState.status === 'loading' ? (
            <div
              id="workspace-auth-skeleton"
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)]"
            />
          ) : (
            <div className="flex items-center gap-1.5">
              <a
                href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : `/problems/${problem.slug}`)}`}
                className="px-2.5 py-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] transition-colors whitespace-nowrap"
              >
                Log in
              </a>
              <a
                href="/signup"
                className="px-2.5 py-1 text-xs font-medium text-[var(--color-on-accent)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-[var(--radius-control)] transition-colors whitespace-nowrap"
              >
                Sign up
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Switcher (Visible on small screens < 1024px) */}
      <div className="lg:hidden shrink-0 flex items-center justify-around border-b border-[var(--color-border)] bg-[var(--color-surface)] text-xs">
        <button
          type="button"
          data-mobile-tab="description"
          onClick={() => setActiveMobileTab('description')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-colors ${
            activeMobileTab === 'description'
              ? 'border-[var(--color-border-strong)] text-[var(--color-text)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          Description
        </button>
        <button
          type="button"
          data-mobile-tab="code"
          onClick={() => setActiveMobileTab('code')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-colors ${
            activeMobileTab === 'code'
              ? 'border-[var(--color-border-strong)] text-[var(--color-text)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          Code
        </button>
        <button
          type="button"
          data-mobile-tab="console"
          onClick={() => setActiveMobileTab('console')}
          className={`flex-1 py-2 text-xs font-medium text-center border-b-2 transition-colors ${
            activeMobileTab === 'console'
              ? 'border-[var(--color-border-strong)] text-[var(--color-text)]'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          Console
        </button>
      </div>

      {/* Transparent viewport overlay during active drag so Monaco/iframes/panes cannot swallow events or select text */}
      {isDragging && (
        <div
          data-testid="split-drag-overlay"
          aria-hidden="true"
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`fixed inset-0 z-40 bg-transparent select-none ${
            activeDragAxis === 'x' ? 'cursor-col-resize' : 'cursor-row-resize'
          }`}
        />
      )}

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
          className={`flex flex-col min-w-0 rounded-[var(--radius-card)] border overflow-hidden transition-colors bg-[var(--color-surface)] border-[var(--color-border)] ${
            activeMobileTab !== 'description' ? 'hidden lg:flex' : 'flex w-full'
          } ${isDragging ? 'pointer-events-none' : ''}`}
        >
          {/* Tab Strip: Description (Active), Solutions (Disabled), Submissions (Active) */}
          <div className="h-9 shrink-0 flex items-center justify-between px-2 border-b select-none bg-[var(--color-surface-raised)] border-[var(--color-border)]">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {/* Description Tab */}
              <button
                type="button"
                onClick={() => {
                  setActiveLeftTab('description');
                  setSelectedSubmissionId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                  activeLeftTab === 'description'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border-strong)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-transparent'
                }`}
              >
                <FileText size={13} strokeWidth={1.5} />
                <span>Description</span>
              </button>

              {/* Solutions Tab (Disabled: Coming soon) */}
              <div className="relative group/tab">
                <button
                  type="button"
                  disabled
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[var(--radius-control)] text-[var(--color-text-subtle-aa)] opacity-50 cursor-not-allowed"
                >
                  <Users size={13} strokeWidth={1.5} />
                  <span>Solutions</span>
                </button>
                <div className="absolute top-full left-0 mt-1 hidden group-hover/tab:block px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border-strong)] text-[var(--color-text)] text-[10px] font-mono whitespace-nowrap z-50">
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
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                  activeLeftTab === 'submissions'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border-strong)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-transparent'
                }`}
              >
                <History size={13} strokeWidth={1.5} />
                <span>Submissions</span>
                {submissionsList.length > 0 && (
                  <span className="ml-1 text-[10px] font-mono px-1.5 py-0.2 rounded-[var(--radius-pill)] bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]">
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
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-tight mb-2.5 text-[var(--color-text)]">
                    {problem.problemNumber ? `${problem.problemNumber}. ` : ''}
                    {problem.title}
                  </h1>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-[var(--radius-pill)] border ${difficultyBadgeStyle(problem.difficulty)}`}>
                      {problem.difficulty}
                    </span>

                    {problem.tags &&
                      problem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-mono px-2 py-0.5 rounded-[var(--radius-control)] border transition-colors bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] border-[var(--color-border)]"
                        >
                          {tag}
                        </span>
                      ))}
                  </div>
                </div>

                {/* Markdown Problem Description */}
                <div
                  className="problem-markdown-content prose prose-invert prose-sm max-w-none mb-6 text-[var(--color-text-muted)]"
                  dangerouslySetInnerHTML={{ __html: problem.descriptionHtml || '' }}
                />

                {/* Constraints Block */}
                {problem.constraintsText && (
                  <div className="p-4 rounded-[var(--radius-card)] border mt-4 bg-[var(--color-canvas)] border-[var(--color-border)]">
                    <h3 className="text-xs font-mono font-medium uppercase tracking-[0.06em] text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
                      <Shield size={13} strokeWidth={1.5} aria-hidden="true" />
                      Constraints
                    </h3>
                    <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-[var(--color-text)]">
                      {problem.constraintsText}
                    </pre>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Bar */}
              <div className="h-10 shrink-0 px-4 border-t flex items-center justify-between text-xs transition-colors bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-text-subtle-aa)]">
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span>Time: {problem.timeLimitMs}ms</span>
                  <span>•</span>
                  <span>Memory: {Math.round(problem.memoryLimitKb / 1024)}MB</span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                    linkCopied ? 'text-[var(--color-success)] bg-[var(--color-success-bg)]' : 'hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                  title="Copy link to problem"
                >
                  {linkCopied ? <Check size={12} strokeWidth={1.5} /> : <Copy size={12} strokeWidth={1.5} />}
                  <span>{linkCopied ? 'Link Copied!' : 'Share Link'}</span>
                </button>
              </div>
            </>
          )}

          {/* TAB 2: SUBMISSIONS VIEW */}
          {activeLeftTab === 'submissions' && (
            <div className="flex-1 overflow-y-auto p-4 slim-scrollbar flex flex-col">
              {!authState.verified && authState.status !== 'anonymous' ? (
                <div className="flex flex-col items-center justify-center my-auto py-12 text-[var(--color-text-subtle-aa)] gap-2">
                  <Loader2 size={20} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                  <span className="text-xs">Checking session...</span>
                </div>
              ) : !currentUser ? (
                /* Unauthenticated View */
                <div className="flex flex-col items-center justify-center my-auto p-6 text-center">
                  <div className="w-10 h-10 rounded-[var(--radius-card)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center mb-3">
                    <LogIn size={18} strokeWidth={1.5} />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--color-text)] mb-1">Sign in to view submissions</h3>
                  <p className="text-xs text-[var(--color-text-muted)] max-w-xs mb-4">
                    Your past submissions and solutions for this problem are stored in your account.
                  </p>
                  <a
                    href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname : `/problems/${problem.slug}`)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-xs font-medium transition-colors"
                  >
                    Log In / Sign Up
                  </a>
                </div>
              ) : selectedSubmissionId ? (
                /* Single Submission Detail View */
                <div className="flex flex-col h-full space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border)]">
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionId(null)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
                    >
                      <ArrowLeft size={14} strokeWidth={1.5} />
                      <span>Back to all submissions</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLoadSubmissionIntoEditor}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] transition-colors cursor-pointer"
                      title="Load this code into the active editor"
                    >
                      <Download size={12} strokeWidth={1.5} />
                      <span>Load into editor</span>
                    </button>
                  </div>

                  {loadingDetail || !submissionDetail ? (
                    <div className="flex items-center justify-center py-12 text-[var(--color-text-muted)] text-xs gap-2">
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                      <span>Loading submission detail...</span>
                    </div>
                  ) : (
                    <div className="space-y-3 flex-1 flex flex-col">
                      {/* Meta header */}
                      <div className="flex items-center justify-between flex-wrap gap-2 bg-[var(--color-surface-raised)] p-3 rounded-[var(--radius-card)] border border-[var(--color-border)]">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-[var(--radius-pill)] border ${verdictBadgeStyle(
                              submissionDetail.verdict
                            )}`}
                          >
                            {formatVerdictLabel(submissionDetail.verdict)}
                          </span>
                          <span className="text-xs text-[var(--color-text-muted)]">
                            ({submissionDetail.passedCount}/{submissionDetail.totalCount} cases passed)
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)] font-mono">
                          {submissionDetail.runtimeMs != null && (
                            <span className="flex items-center gap-1">
                              <Clock size={12} strokeWidth={1.5} />
                              <span>{submissionDetail.runtimeMs} ms</span>
                            </span>
                          )}
                          {submissionDetail.memoryKb != null && (
                            <span className="flex items-center gap-1">
                              <Cpu size={12} strokeWidth={1.5} />
                              <span>{Math.round(submissionDetail.memoryKb / 1024)} MB</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Error message (if compile or runtime error) */}
                      {submissionDetail.errorMessage && (
                        <div className="p-3 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-card)]">
                          <span className="text-[11px] font-semibold text-[var(--color-error)] block mb-1">Error Message:</span>
                          <pre className="text-xs text-[var(--color-text)] font-mono whitespace-pre-wrap">
                            {submissionDetail.errorMessage}
                          </pre>
                        </div>
                      )}

                      {/* Submitted Source Code Viewer */}
                      <div className="flex-1 flex flex-col min-h-[220px] rounded-[var(--radius-card)] border border-[var(--color-border)] overflow-hidden bg-[var(--color-surface)]">
                        <div className="h-7 px-3 flex items-center justify-between bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)]">
                          <span className="uppercase">{submissionDetail.language}</span>
                          <span>Submitted Code</span>
                        </div>
                        <div className={`flex-1 ${isDragging ? 'pointer-events-none select-none' : ''}`}>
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
                              fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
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
                  <div className="flex items-center justify-between pb-1 border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                    <span className="font-medium text-[var(--color-text)]">Your Submissions</span>
                    <button
                      type="button"
                      onClick={fetchSubmissions}
                      disabled={loadingSubmissions}
                      className="text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:underline cursor-pointer"
                    >
                      Refresh
                    </button>
                  </div>

                  {loadingSubmissions ? (
                    <div className="flex items-center justify-center py-12 text-[var(--color-text-muted)] text-xs gap-2">
                      <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                      <span>Loading submissions...</span>
                    </div>
                  ) : submissionsList.length === 0 ? (
                    <div className="text-center py-12 text-[var(--color-text-subtle-aa)] text-xs">
                      <Terminal size={28} strokeWidth={1.5} className="mx-auto mb-2 opacity-40" />
                      <p className="font-medium text-[var(--color-text-muted)]">No submissions yet.</p>
                      <p className="text-[11px] mt-1 text-[var(--color-text-subtle-aa)]">
                        Solve this problem and click "Submit" to test your solution against all cases.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {submissionsList.map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => handleViewSubmissionDetail(sub.id)}
                          className="p-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)] transition-colors cursor-pointer flex items-center justify-between group"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-pill)] border ${verdictBadgeStyle(
                                  sub.verdict
                                )}`}
                              >
                                {formatVerdictLabel(sub.verdict)}
                              </span>
                              <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">
                                {sub.language}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--color-text-subtle-aa)]">
                              Passed {sub.passedCount}/{sub.totalCount} test cases
                            </div>
                          </div>

                          <div className="text-right space-y-1">
                            <div className="text-xs font-mono text-[var(--color-text)]">
                              {sub.runtimeMs != null ? `${sub.runtimeMs} ms` : '-'}
                            </div>
                            <div className="text-[10px] text-[var(--color-text-subtle-aa)] flex items-center gap-1 justify-end font-mono">
                              <Calendar size={10} strokeWidth={1.5} />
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
        <SplitHandle
          axis="x"
          value={splitX}
          isDraggingAxis={isDraggingX}
          isAnyDragging={isDragging}
          isHovered={hoveredHandle === 'x'}
          tooltipSideClass="right-full mr-2 top-1/2 -translate-y-1/2"
          onPointerDown={handleSplitPointerDown}
          onLostPointerCapture={handleSplitLostPointerCapture}
          onDoubleClick={handleSplitReset}
          onKeyDown={handleSplitKeyDown}
          onHoverChange={handleSplitHoverChange}
        />

        {/* ----------------------------------------------------------------- */}
        {/* RIGHT AREA: Code Card (Top) + Split (Y) + Console Card (Bottom)    */}
        {/* ----------------------------------------------------------------- */}
        <div
          ref={rightPaneRef}
          style={{ width: `${100 - splitX}%` }}
          className={`flex-1 min-w-0 flex flex-col h-full overflow-hidden ${
            activeMobileTab === 'description' ? 'hidden lg:flex' : 'flex w-full'
          } ${isFullscreen ? 'fixed inset-0 z-50 p-2 bg-[var(--color-canvas)]' : ''}`}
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
            className={`flex flex-col rounded-[var(--radius-card)] border overflow-hidden transition-colors bg-[var(--color-surface)] border-[var(--color-border)] ${
              activeMobileTab === 'console' && !isFullscreen ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Code Card Toolbar */}
            <div className="h-9 shrink-0 px-3 flex items-center justify-between border-b select-none bg-[var(--color-surface-raised)] border-[var(--color-border)]">
              {/* Left: Code Label & Language Selector */}
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs font-mono font-medium uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                  <Code2 size={14} strokeWidth={1.5} className="text-[var(--color-text-muted)]" />
                  <span className="hidden sm:inline">Code</span>
                </span>

                <div className="h-3.5 w-[1px] bg-[var(--color-border)] mx-1 hidden sm:block" />

                <select
                  id="language-select"
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  disabled={isRunning || isSubmitting}
                  className="text-xs font-medium rounded-[var(--radius-control)] px-2 py-0.5 border cursor-pointer focus:outline-none focus:border-[var(--color-border-strong)] transition-colors bg-[var(--color-canvas)] text-[var(--color-text)] border-[var(--color-border)]"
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
                  className="p-1.5 rounded-[var(--radius-control)] transition-colors text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  title="Format code (Monaco Formatter)"
                  aria-label="Format code"
                >
                  <AlignLeft size={13} strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="p-1.5 rounded-[var(--radius-control)] transition-colors text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  title="Reset to starter code"
                  aria-label="Reset to starter code"
                >
                  <RotateCcw size={13} strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-1.5 rounded-[var(--radius-control)] transition-colors text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
                  aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                >
                  {isFullscreen ? <Minimize2 size={13} strokeWidth={1.5} /> : <Maximize2 size={13} strokeWidth={1.5} />}
                </button>
              </div>
            </div>

            {/* Monaco Editor Component */}
            <div className={`flex-1 min-h-[80px] relative bg-[var(--color-surface)] ${isDragging ? 'pointer-events-none select-none' : ''}`}>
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
                  fontSize: editorPrefs?.editorFontSize ?? 13,
                  fontFamily: "var(--font-mono), 'JetBrains Mono', 'Fira Code', monospace",
                  scrollBeyondLastLine: false,
                  lineNumbers: 'on',
                  padding: { top: 12, bottom: 12 },
                  tabSize: editorPrefs?.tabSize ?? 4,
                  wordWrap: 'on',
                }}
                loading={
                  <div className="flex items-center justify-center h-full text-[var(--color-text-muted)] text-xs gap-2">
                    <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                    <span>Loading Monaco Editor...</span>
                  </div>
                }
              />
            </div>

            {/* Footer Status Bar: Autosave & Cursor Ln/Col */}
            <div className="h-6 shrink-0 px-3 border-t flex items-center justify-between text-[11px] font-mono select-none bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-text-subtle-aa)]">
              <div className="flex items-center gap-1.5">
                {saveStatus === 'saving' ? (
                  <span className="flex items-center gap-1 text-[var(--color-warning)]">
                    <Loader2 size={10} strokeWidth={1.5} className="animate-spin" />
                    <span>Saving...</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[var(--color-success)]">
                    <Check size={10} strokeWidth={1.5} />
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
            <SplitHandle
              axis="y"
              value={splitY}
              isDraggingAxis={isDraggingY}
              isAnyDragging={isDragging}
              isHovered={hoveredHandle === 'y'}
              tooltipSideClass="bottom-full mb-2 left-1/2 -translate-x-1/2"
              onPointerDown={handleSplitPointerDown}
              onLostPointerCapture={handleSplitLostPointerCapture}
              onDoubleClick={handleSplitReset}
              onKeyDown={handleSplitKeyDown}
              onHoverChange={handleSplitHoverChange}
            />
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
              className={`flex flex-col rounded-[var(--radius-card)] border overflow-hidden transition-colors bg-[var(--color-surface)] border-[var(--color-border)] ${
                activeMobileTab === 'code' ? 'hidden lg:flex' : 'flex'
              } ${isDragging ? 'pointer-events-none' : ''}`}
            >
              {/* Console Tab Strip & Collapse Toggle */}
              <div className="h-9 shrink-0 px-2 flex items-center justify-between border-b select-none bg-[var(--color-surface-raised)] border-[var(--color-border)]">
                <div className="flex items-center gap-1">
                  {/* Testcase Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConsoleTab('testcase');
                      if (isConsoleCollapsed) setIsConsoleCollapsed(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                      activeConsoleTab === 'testcase'
                        ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border-strong)]'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-transparent'
                    }`}
                  >
                    <Terminal size={13} strokeWidth={1.5} />
                    <span>Testcase</span>
                  </button>

                  {/* Test Result Tab */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConsoleTab('result');
                      if (isConsoleCollapsed) setIsConsoleCollapsed(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                      activeConsoleTab === 'result'
                        ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border-strong)]'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-transparent'
                    }`}
                  >
                    {lastExecutionMode === 'submit' && submitResult ? (
                      submitResult.verdict === 'ACCEPTED' ? (
                        <CheckCircle2 size={13} strokeWidth={1.5} className="text-[var(--color-success)]" />
                      ) : (
                        <XCircle size={13} strokeWidth={1.5} className="text-[var(--color-error)]" />
                      )
                    ) : runResult ? (
                      runResult.allPassed ? (
                        <CheckCircle2 size={13} strokeWidth={1.5} className="text-[var(--color-success)]" />
                      ) : (
                        <XCircle size={13} strokeWidth={1.5} className="text-[var(--color-error)]" />
                      )
                    ) : (
                      <CheckCircle2 size={13} strokeWidth={1.5} />
                    )}
                    <span>{lastExecutionMode === 'submit' ? 'Submit Result' : 'Test Result'}</span>
                  </button>
                </div>

                {/* Right: Collapse/Expand Chevron */}
                <button
                  type="button"
                  onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                  className="p-1 rounded-[var(--radius-control)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
                  title={isConsoleCollapsed ? 'Expand Console' : 'Collapse Console'}
                  aria-label="Toggle Console collapse"
                >
                  {isConsoleCollapsed ? <ChevronUp size={15} strokeWidth={1.5} /> : <ChevronDown size={15} strokeWidth={1.5} />}
                </button>
              </div>

              {/* Console Body Area */}
              {!isConsoleCollapsed && (
                <div className="flex-1 overflow-y-auto p-4 slim-scrollbar font-mono text-xs">
                  {/* TAB 1: TESTCASE TAB */}
                  {activeConsoleTab === 'testcase' && (
                    <div className="space-y-3">
                      {/* Case Chips */}
                      <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2">
                        {problem.sampleTestCases.map((tc, idx) => (
                          <button
                            key={tc.id || idx}
                            type="button"
                            onClick={() => setSelectedCaseIdx(idx)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-control)] text-xs font-sans font-medium transition-colors cursor-pointer ${
                              selectedCaseIdx === idx
                                ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border-strong)] font-semibold'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] border border-transparent'
                            }`}
                          >
                            <span>Case {idx + 1}</span>
                          </button>
                        ))}
                      </div>

                      {/* Active Case Input Display */}
                      {problem.sampleTestCases[selectedCaseIdx] && (
                        <div className="flex flex-col gap-2">
                          <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Sample Input:</span>
                          <pre className="p-3 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-canvas)] border-[var(--color-border)] text-[var(--color-text)]">
                            {problem.sampleTestCases[selectedCaseIdx].input}
                          </pre>

                          <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans mt-1">Expected Output:</span>
                          <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-success-bg)] border-[var(--color-success)]/25 text-[var(--color-success)]">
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
                        <div className="flex flex-col items-center justify-center py-8 text-[var(--color-text-muted)] gap-2 font-sans">
                          <Loader2 size={24} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" />
                          <span className="text-xs">
                            {isSubmitting
                              ? 'Running solution against all test cases (sample and hidden)...'
                              : 'Executing solution against sample cases...'}
                          </span>
                        </div>
                      )}

                      {/* Initial Empty State */}
                      {!isRunning && !isSubmitting && !runResult && !submitResult && !errorMessage && (
                        <div className="flex flex-col items-center justify-center py-8 text-[var(--color-text-subtle-aa)] font-sans text-center">
                          <Terminal size={28} strokeWidth={1.5} className="mb-2 opacity-50" />
                          <p className="text-xs font-medium text-[var(--color-text-muted)]">You must run or submit your code first.</p>
                          <p className="text-[11px] text-[var(--color-text-subtle-aa)] mt-0.5">
                            Click "Run" for sample cases, or "Submit" to test all test cases.
                          </p>
                        </div>
                      )}

                      {/* Error or Unavailable Banner */}
                      {!isRunning && !isSubmitting && errorMessage && (
                        <div
                          className={`p-3 rounded-[var(--radius-card)] border font-sans mb-3 ${
                            errorCode === 'JUDGE0_UNAVAILABLE'
                              ? 'bg-[var(--color-warning-bg)] border-[var(--color-warning)]/30 text-[var(--color-warning)]'
                              : 'bg-[var(--color-error-bg)] border-[var(--color-error)]/30 text-[var(--color-error)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold text-xs mb-1">
                            <AlertTriangle size={15} strokeWidth={1.5} />
                            <span>{errorCode === 'JUDGE0_UNAVAILABLE' ? 'Judge0 Service Unavailable' : 'Execution Notice'}</span>
                          </div>
                          <p className="text-xs text-[var(--color-text)] leading-relaxed">{errorMessage}</p>
                        </div>
                      )}

                      {/* SUBMIT RESULT VIEW (when Submit was clicked) */}
                      {!isSubmitting && lastExecutionMode === 'submit' && submitResult && (
                        <div className="flex flex-col gap-3">
                          {/* Overall Submit Status Banner */}
                          <div className="flex items-center justify-between font-sans flex-wrap gap-2 pb-2 border-b border-[var(--color-border)]">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-lg font-semibold tracking-tight ${
                                  submitResult.verdict === 'ACCEPTED'
                                    ? 'text-[var(--color-success)]'
                                    : submitResult.verdict === 'TIME_LIMIT_EXCEEDED'
                                    ? 'text-[var(--color-warning)]'
                                    : 'text-[var(--color-error)]'
                                }`}
                              >
                                {formatVerdictLabel(submitResult.verdict)}
                              </span>
                              <span className="text-xs text-[var(--color-text-muted)]">
                                ({submitResult.passedCount}/{submitResult.totalCount} test cases passed)
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-[var(--color-text-muted)] text-xs font-mono">
                              {submitResult.runtimeMs != null && (
                                <span className="flex items-center gap-1">
                                  <Clock size={12} strokeWidth={1.5} />
                                  <span>{submitResult.runtimeMs} ms</span>
                                </span>
                              )}
                              {submitResult.memoryKb != null && (
                                <span className="flex items-center gap-1">
                                  <Cpu size={12} strokeWidth={1.5} />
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
                                <div className="p-3.5 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-card)]">
                                  <div className="flex items-center gap-2 text-[var(--color-error)] font-semibold text-xs mb-1">
                                    <XCircle size={15} strokeWidth={1.5} />
                                    <span>Failed on test case {submitResult.failedCaseNumber} (hidden)</span>
                                  </div>
                                  <p className="text-xs text-[var(--color-text-muted)] leading-relaxed font-normal">
                                    Your solution passed {submitResult.passedCount} test cases, but failed on hidden test case {submitResult.failedCaseNumber}.
                                    Hidden test case inputs and expected outputs are not shown to protect challenge integrity.
                                  </p>
                                </div>
                              )}

                              {/* If failed on a sample test case */}
                              {submitResult.failedCaseIsSample && submitResult.sampleTestCaseResult && (
                                <div className="space-y-2 font-mono">
                                  <div className="text-xs text-[var(--color-error)] font-sans font-semibold">
                                    Failed on Sample Case {submitResult.sampleTestCaseResult.orderIndex + 1}:
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[var(--color-text-muted)] font-sans">Input:</span>
                                    <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-canvas)] border-[var(--color-border)] text-[var(--color-text)]">
                                      {submitResult.sampleTestCaseResult.input}
                                    </pre>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[var(--color-text-muted)] font-sans">Your Output:</span>
                                    <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto border-[var(--color-error)]/30 text-[var(--color-error)] bg-[var(--color-error-bg)]">
                                      {submitResult.sampleTestCaseResult.actualOutput || '(No stdout)'}
                                    </pre>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[var(--color-text-muted)] font-sans">Expected Output:</span>
                                    <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-success-bg)] border-[var(--color-success)]/25 text-[var(--color-success)]">
                                      {submitResult.sampleTestCaseResult.expectedOutput}
                                    </pre>
                                  </div>
                                </div>
                              )}

                              {/* Compiler / Error output */}
                              {submitResult.errorMessage && (
                                <div className="space-y-1 font-mono">
                                  <div className="flex items-center justify-between text-[var(--color-error)] font-semibold font-sans text-xs">
                                    <span>Error Message:</span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyCompilerOutput(submitResult.errorMessage || '')}
                                      className="text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-control)] border transition-colors bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] border-[var(--color-border)] cursor-pointer"
                                    >
                                      {compileCopied ? 'Copied' : 'Copy'}
                                    </button>
                                  </div>
                                  <pre className="p-3 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-control)] text-[var(--color-text)] overflow-x-auto whitespace-pre-wrap text-[11px] leading-relaxed">
                                    {submitResult.errorMessage}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}

                          {submitResult.verdict === 'ACCEPTED' && (
                            <div className="p-4 bg-[var(--color-success-bg)] border border-[var(--color-success)]/30 rounded-[var(--radius-card)] text-center font-sans space-y-1">
                              <CheckCircle2 size={28} strokeWidth={1.5} className="mx-auto text-[var(--color-success)] mb-1" />
                              <h4 className="text-sm font-semibold text-[var(--color-success)]">All Test Cases Passed</h4>
                              <p className="text-xs text-[var(--color-text-muted)]">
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
                              <div className="flex items-center justify-between text-[var(--color-error)] font-semibold font-sans text-xs">
                                <span className="flex items-center gap-1.5">
                                  <XCircle size={14} strokeWidth={1.5} />
                                  <span>Compilation Error</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCompilerOutput(runResult.compileOutput || '')}
                                  className="text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-control)] border transition-colors bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] border-[var(--color-border)] cursor-pointer"
                                >
                                  {compileCopied ? 'Copied' : 'Copy Message'}
                                </button>
                              </div>
                              <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Compiler Output:</span>
                              <pre className="p-3 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-control)] text-[var(--color-text)] overflow-x-auto whitespace-pre-wrap text-[11px] leading-relaxed">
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
                                    className={`text-base font-semibold tracking-tight ${
                                      runResult.allPassed
                                        ? 'text-[var(--color-success)]'
                                        : runResult.status === 'Time Limit Exceeded'
                                        ? 'text-[var(--color-warning)]'
                                        : 'text-[var(--color-error)]'
                                    }`}
                                  >
                                    {runResult.status} ({runResult.totalPassed}/{runResult.totalCases} passed)
                                  </span>
                                </div>

                                {runResult.testCases[selectedCaseIdx] && (
                                  <div className="flex items-center gap-3 text-[var(--color-text-muted)] text-xs font-mono">
                                    {runResult.testCases[selectedCaseIdx].time && (
                                      <span className="flex items-center gap-1">
                                        <Clock size={12} strokeWidth={1.5} />
                                        <span>{runResult.testCases[selectedCaseIdx].time}</span>
                                      </span>
                                    )}
                                    {runResult.testCases[selectedCaseIdx].memory && (
                                      <span className="flex items-center gap-1">
                                        <Cpu size={12} strokeWidth={1.5} />
                                        <span>{runResult.testCases[selectedCaseIdx].memory}</span>
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Case Selection Chips */}
                              <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2">
                                {runResult.testCases.map((tc, idx) => (
                                  <button
                                    key={tc.testCaseId || idx}
                                    type="button"
                                    onClick={() => setSelectedCaseIdx(idx)}
                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-control)] text-xs font-sans font-medium transition-colors cursor-pointer ${
                                      selectedCaseIdx === idx
                                        ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border-strong)] font-semibold'
                                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] border border-transparent'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        tc.passed ? 'bg-[var(--color-success)]' : 'bg-[var(--color-error)]'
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
                                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Input:</span>
                                    <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-canvas)] border-[var(--color-border)] text-[var(--color-text)]">
                                      {runResult.testCases[selectedCaseIdx].input}
                                    </pre>
                                  </div>

                                  {/* Your Output */}
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Your Output:</span>
                                    <pre
                                      className={`p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto ${
                                        runResult.testCases[selectedCaseIdx].passed
                                          ? 'border-[var(--color-success)]/30 text-[var(--color-success)] bg-[var(--color-success-bg)]'
                                          : 'border-[var(--color-error)]/30 text-[var(--color-error)] bg-[var(--color-error-bg)]'
                                      }`}
                                    >
                                      {runResult.testCases[selectedCaseIdx].actualOutput || '(No stdout)'}
                                    </pre>
                                  </div>

                                  {/* Expected Output */}
                                  <div className="flex flex-col gap-1">
                                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Expected Output:</span>
                                    <pre className="p-2.5 rounded-[var(--radius-control)] border text-xs whitespace-pre overflow-x-auto bg-[var(--color-success-bg)] border-[var(--color-success)]/25 text-[var(--color-success)]">
                                      {runResult.testCases[selectedCaseIdx].expectedOutput}
                                    </pre>
                                  </div>

                                  {/* Standard Error (if any) */}
                                  {runResult.testCases[selectedCaseIdx].stderr && (
                                    <div className="flex flex-col gap-1 mt-1">
                                      <span className="text-[11px] font-medium text-[var(--color-error)] font-sans">Standard Error:</span>
                                      <pre className="p-2.5 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-control)] text-[var(--color-text)] whitespace-pre-wrap text-[11px]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-w-md w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-panel)] p-6">
            <h3 className="text-base font-semibold text-[var(--color-text)] mb-2">Reset Starter Code?</h3>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed mb-6">
              Are you sure you want to revert your code to the original starter template? All of your unsaved edits in{' '}
              <strong className="text-[var(--color-text)] font-medium">
                {LANGUAGES.find((l) => l.key === selectedLanguage)?.label}
              </strong>{' '}
              will be discarded.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-medium rounded-[var(--radius-control)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetStarterCode}
                className="px-4 py-2 text-xs font-medium rounded-[var(--radius-control)] text-[var(--color-on-accent)] bg-[var(--color-error)] hover:opacity-90 transition-opacity cursor-pointer"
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
