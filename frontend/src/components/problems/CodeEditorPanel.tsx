import React, { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { RotateCcw, Loader2, Play, AlertCircle, X } from 'lucide-react';
import { apiFetch, ApiError } from '../../lib/api';
import { getCurrentUser } from '../../lib/auth';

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

interface CodeEditorPanelProps {
  slug: string;
  starterCodes: Record<string, string>;
  sampleTestCases: SampleTestCase[];
  timeLimitMs: number;
  memoryLimitKb: number;
}

const LANGUAGES = [
  { key: 'python', label: 'Python (3.x)', monacoLang: 'python' },
  { key: 'java', label: 'Java (OpenJDK)', monacoLang: 'java' },
  { key: 'cpp', label: 'C++ (GCC)', monacoLang: 'cpp' },
  { key: 'javascript', label: 'JavaScript (Node.js)', monacoLang: 'javascript' },
];

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  slug,
  starterCodes,
  sampleTestCases,
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('python');
  const [codes, setCodes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    LANGUAGES.forEach((lang) => {
      initial[lang.key] = starterCodes[lang.key] || '';
    });
    return initial;
  });

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<RunCodeResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Load drafts from localStorage on mount
  useEffect(() => {
    setCodes((prev) => {
      const updated = { ...prev };
      LANGUAGES.forEach((lang) => {
        try {
          const draft = localStorage.getItem(`bugsnip_draft_${slug}_${lang.key}`);
          if (draft && draft.trim().length > 0) {
            updated[lang.key] = draft;
          }
        } catch {
          // localStorage disabled or quota exceeded
        }
      });
      return updated;
    });
  }, [slug]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
  };

  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || '';
    setCodes((prev) => ({
      ...prev,
      [selectedLanguage]: newCode,
    }));

    try {
      localStorage.setItem(`bugsnip_draft_${slug}_${selectedLanguage}`, newCode);
    } catch {
      // Ignore localStorage write failures
    }
  };

  const handleResetCode = () => {
    const original = starterCodes[selectedLanguage] || '';
    setCodes((prev) => ({
      ...prev,
      [selectedLanguage]: original,
    }));
    try {
      localStorage.removeItem(`bugsnip_draft_${slug}_${selectedLanguage}`);
    } catch {
      // Ignore
    }
  };

  const handleRunCode = useCallback(async () => {
    if (isRunning) return;

    // Reset previous execution messages
    setErrorMessage(null);
    setErrorCode(null);

    // Verify authentication status first
    try {
      const user = await getCurrentUser();
      if (!user) {
        const returnUrl = encodeURIComponent(window.location.pathname);
        window.location.href = `/login?next=${returnUrl}`;
        return;
      }
    } catch {
      const returnUrl = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${returnUrl}`;
      return;
    }

    setIsRunning(true);
    setRunResult(null);

    try {
      const currentCode = codes[selectedLanguage] || '';
      const response = await apiFetch<RunCodeResponse>(`/api/problems/${slug}/run`, {
        method: 'POST',
        body: JSON.stringify({
          language: selectedLanguage,
          sourceCode: currentCode,
        }),
      });

      setRunResult(response);
      setActiveTab(0);
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          const returnUrl = encodeURIComponent(window.location.pathname);
          window.location.href = `/login?next=${returnUrl}`;
          return;
        }

        const dataCode = err.data?.errorCode;
        setErrorCode(dataCode || null);

        if (dataCode === 'JUDGE0_UNAVAILABLE' || err.status === 503) {
          setErrorMessage(
            err.message || 'Execution service is temporarily busy or unavailable. Please try again in a few moments.'
          );
        } else if (dataCode === 'RATE_LIMIT_EXCEEDED' || err.status === 429) {
          setErrorMessage(
            err.message || 'Rate limit exceeded (maximum 10 executions per minute). Please wait a moment.'
          );
        } else {
          setErrorMessage(err.message || 'An error occurred while executing your code.');
        }
      } else {
        setErrorMessage(err?.message || 'Unable to connect to the execution server.');
      }
    } finally {
      setIsRunning(false);
    }
  }, [codes, isRunning, selectedLanguage, slug]);

  // Keyboard shortcut Ctrl+Enter / Cmd+Enter to run
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRunCode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleRunCode]);

  const currentMonacoLang =
    LANGUAGES.find((l) => l.key === selectedLanguage)?.monacoLang || 'python';

  const copyCompilerOutput = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-card)] overflow-hidden">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <label htmlFor="language-select" className="text-xs font-mono font-medium uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Language
          </label>
          <select
            id="language-select"
            value={selectedLanguage}
            onChange={handleLanguageChange}
            disabled={isRunning}
            className="bg-[var(--color-canvas)] text-[var(--color-text)] border border-[var(--color-border)] rounded-[var(--radius-control)] px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[var(--color-border-strong)] transition-colors cursor-pointer"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.key} value={lang.key}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetCode}
            disabled={isRunning}
            className="text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] bg-transparent hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-[var(--radius-control)] px-2.5 py-1.5 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Reset to starter template"
          >
            <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={isRunning}
            className="text-xs font-medium text-[var(--color-on-accent)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-[var(--radius-control)] px-4 py-1.5 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>
                <Loader2 size={14} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play size={13} strokeWidth={1.5} className="fill-current" aria-hidden="true" />
                <span>Run Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Monaco Editor Container */}
      <div className="flex-1 min-h-[360px] relative bg-[var(--color-surface)]">
        <Editor
          height="100%"
          language={currentMonacoLang}
          value={codes[selectedLanguage] || ''}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13.5,
            fontFamily: "var(--font-mono), 'JetBrains Mono', Menlo, Monaco, Consolas, monospace",
            tabSize: 4,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            padding: { top: 12, bottom: 12 },
            smoothScrolling: true,
          }}
          loading={
            <div className="flex items-center justify-center h-full text-[var(--color-text-muted)] text-xs gap-2">
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" aria-hidden="true" />
              Loading editor...
            </div>
          }
        />
      </div>

      {/* Results / Status Panel */}
      <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col min-h-[220px] max-h-[360px] overflow-hidden">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface-raised)]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-medium text-[var(--color-text-muted)] uppercase tracking-[0.06em]">Test Results</span>
            {runResult && (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-[var(--radius-pill)] border ${
                  runResult.allPassed
                    ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success)]/30'
                    : runResult.status === 'Compilation Error'
                    ? 'bg-[var(--color-error-bg)] text-[var(--color-error)] border-[var(--color-error)]/30'
                    : 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning)]/30'
                }`}
              >
                {runResult.status} ({runResult.totalPassed}/{runResult.totalCases} passed)
              </span>
            )}
          </div>

          <div className="text-[11px] text-[var(--color-text-subtle-aa)] flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded text-[10px] font-mono text-[var(--color-text-muted)]">Ctrl</kbd>+
            <kbd className="px-1.5 py-0.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded text-[10px] font-mono text-[var(--color-text-muted)]">Enter</kbd> to run
          </div>
        </div>

        {/* Panel Content Area */}
        <div className="flex-1 overflow-y-auto p-4 text-xs font-mono">
          {/* Running State */}
          {isRunning && (
            <div className="flex flex-col items-center justify-center py-8 text-[var(--color-text-muted)] gap-2">
              <Loader2 size={24} strokeWidth={1.5} className="animate-spin text-[var(--color-text-muted)]" aria-hidden="true" />
              <span>Submitting code to Judge0 execution engine...</span>
            </div>
          )}

          {/* Error / Service Unavailable State */}
          {!isRunning && errorMessage && (
            <div className={`p-3.5 rounded-[var(--radius-card)] border ${
              errorCode === 'JUDGE0_UNAVAILABLE' || errorCode === 'RATE_LIMIT_EXCEEDED'
                ? 'bg-[var(--color-warning-bg)] border-[var(--color-warning)]/30 text-[var(--color-warning)]'
                : 'bg-[var(--color-error-bg)] border-[var(--color-error)]/30 text-[var(--color-error)]'
            }`}>
              <div className="flex items-center gap-2 font-semibold mb-1 font-sans">
                <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{errorCode === 'JUDGE0_UNAVAILABLE' ? 'Judge0 Service Unavailable' : 'Execution Notice'}</span>
              </div>
              <p className="text-xs font-sans text-[var(--color-text)] leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* Compilation Error Output */}
          {!isRunning && runResult && runResult.compileOutput && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[var(--color-error)] font-semibold font-sans">
                <div className="flex items-center gap-1.5">
                  <X size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Compiler Output:</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCompilerOutput(runResult.compileOutput || '')}
                  className="text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-[var(--radius-control)] px-2 py-0.5 cursor-pointer transition-colors"
                >
                  {isCopied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-control)] text-[var(--color-text)] overflow-x-auto whitespace-pre-wrap text-[11px]">
                {runResult.compileOutput}
              </pre>
            </div>
          )}

          {/* Test Cases Results View */}
          {!isRunning && runResult && !runResult.compileOutput && runResult.testCases && runResult.testCases.length > 0 && (
            <div className="flex flex-col gap-3">
              {/* Test Case Selection Tabs */}
              <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2">
                {runResult.testCases.map((tc, idx) => (
                  <button
                    key={tc.testCaseId || idx}
                    type="button"
                    onClick={() => setActiveTab(idx)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium font-sans cursor-pointer transition-colors ${
                      activeTab === idx
                        ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border-strong)]'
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

              {/* Active Test Case Detail */}
              {runResult.testCases[activeTab] && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-xs font-sans">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--color-text-muted)]">Status:</span>
                      <span
                        className={`font-semibold ${
                          runResult.testCases[activeTab].passed ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'
                        }`}
                      >
                        {runResult.testCases[activeTab].status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[var(--color-text-subtle-aa)] text-[11px] font-mono">
                      {runResult.testCases[activeTab].time && (
                        <span>Time: {runResult.testCases[activeTab].time}</span>
                      )}
                      {runResult.testCases[activeTab].memory && (
                        <span>Memory: {runResult.testCases[activeTab].memory}</span>
                      )}
                    </div>
                  </div>

                  {/* Input Block */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Input:</span>
                    <pre className="p-2.5 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-[var(--radius-control)] text-[var(--color-text)] overflow-x-auto whitespace-pre text-[12px]">
                      {runResult.testCases[activeTab].input}
                    </pre>
                  </div>

                  {/* Expected Output Block */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Expected Output:</span>
                    <pre className="p-2.5 bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-[var(--radius-control)] text-[var(--color-success)] overflow-x-auto whitespace-pre text-[12px]">
                      {runResult.testCases[activeTab].expectedOutput}
                    </pre>
                  </div>

                  {/* Your Output Block */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-[var(--color-text-muted)] font-sans">Your Output:</span>
                    <pre
                      className={`p-2.5 bg-[var(--color-canvas)] border rounded-[var(--radius-control)] overflow-x-auto whitespace-pre text-[12px] ${
                        runResult.testCases[activeTab].passed
                          ? 'border-[var(--color-success)]/40 text-[var(--color-success)]'
                          : 'border-[var(--color-error)]/40 text-[var(--color-error)]'
                      }`}
                    >
                      {runResult.testCases[activeTab].actualOutput || '(Empty output)'}
                    </pre>
                  </div>

                  {/* Stderr (if any) */}
                  {runResult.testCases[activeTab].stderr && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-[var(--color-error)] font-sans">Standard Error:</span>
                      <pre className="p-2.5 bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 rounded-[var(--radius-control)] text-[var(--color-text)] overflow-x-auto whitespace-pre-wrap text-[11px]">
                        {runResult.testCases[activeTab].stderr}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Initial State (Before running) */}
          {!isRunning && !runResult && !errorMessage && (
            <div className="flex flex-col items-center justify-center py-8 text-[var(--color-text-subtle-aa)] font-sans text-center">
              <Play size={28} strokeWidth={1.5} className="mb-2 opacity-60" aria-hidden="true" />
              <p className="text-xs">Click <strong className="text-[var(--color-text)] font-medium">Run Code</strong> to test your solution against the sample test cases.</p>
              <p className="text-[11px] text-[var(--color-text-subtle-aa)] mt-0.5">Execution runs through the isolated Judge0 sandbox.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

