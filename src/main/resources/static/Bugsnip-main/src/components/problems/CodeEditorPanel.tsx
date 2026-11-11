import React, { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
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
    <div className="flex flex-col h-full bg-[#0b1329]/90 border border-white/10 rounded-xl overflow-hidden shadow-2xl">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#080c14]/90 border-b border-white/10 flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <label htmlFor="language-select" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Language
          </label>
          <select
            id="language-select"
            value={selectedLanguage}
            onChange={handleLanguageChange}
            disabled={isRunning}
            className="bg-[#0f172a] text-slate-200 border border-white/15 rounded-md px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#ff5722] transition-colors cursor-pointer"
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
            className="text-xs text-slate-400 hover:text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md px-2.5 py-1.5 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Reset to starter template"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Reset
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={isRunning}
            className="text-xs font-semibold text-white bg-gradient-to-r from-[#ff5722] to-[#f4511e] hover:from-[#ff7043] hover:to-[#ff5722] border border-white/20 rounded-md px-4 py-1.5 transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>
                <svg
                  className="animate-spin h-3.5 w-3.5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span>Running...</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>Run Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Monaco Editor Container */}
      <div className="flex-1 min-h-[360px] relative bg-[#1e1e1e]">
        <Editor
          height="100%"
          language={currentMonacoLang}
          value={codes[selectedLanguage] || ''}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 13.5,
            fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas, monospace",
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
            <div className="flex items-center justify-center h-full text-slate-400 text-xs gap-2">
              <svg className="animate-spin h-4 w-4 text-[#ff5722]" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Loading editor...
            </div>
          }
        />
      </div>

      {/* Results / Status Panel */}
      <div className="border-t border-white/10 bg-[#080c14]/95 flex flex-col min-h-[220px] max-h-[360px] overflow-hidden">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-[#0a101e]/60">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Test Results</span>
            {runResult && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  runResult.allPassed
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : runResult.status === 'Compilation Error'
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                }`}
              >
                {runResult.status} ({runResult.totalPassed}/{runResult.totalCases} passed)
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] text-slate-400">Ctrl</kbd>+
            <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] text-slate-400">Enter</kbd> to run
          </div>
        </div>

        {/* Panel Content Area */}
        <div className="flex-1 overflow-y-auto p-4 text-xs font-mono">
          {/* Running State */}
          {isRunning && (
            <div className="flex flex-col items-center justify-center py-8 text-slate-400 gap-2">
              <svg className="animate-spin h-6 w-6 text-[#ff5722]" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              <span>Submitting code to Judge0 execution engine...</span>
            </div>
          )}

          {/* Error / Service Unavailable State */}
          {!isRunning && errorMessage && (
            <div className={`p-3.5 rounded-lg border ${
              errorCode === 'JUDGE0_UNAVAILABLE'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                : errorCode === 'RATE_LIMIT_EXCEEDED'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}>
              <div className="flex items-center gap-2 font-bold mb-1">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{errorCode === 'JUDGE0_UNAVAILABLE' ? 'Judge0 Service Unavailable' : 'Execution Notice'}</span>
              </div>
              <p className="text-xs font-sans text-slate-300 leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* Compilation Error Output */}
          {!isRunning && runResult && runResult.compileOutput && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-rose-400 font-bold">
                <div className="flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  <span>Compiler Output:</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCompilerOutput(runResult.compileOutput || '')}
                  className="text-[11px] text-slate-400 hover:text-slate-200 bg-white/5 border border-white/10 rounded px-2 py-0.5 cursor-pointer"
                >
                  {isCopied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <pre className="p-3 bg-rose-950/20 border border-rose-800/30 rounded-lg text-rose-200 overflow-x-auto whitespace-pre-wrap text-[11px]">
                {runResult.compileOutput}
              </pre>
            </div>
          )}

          {/* Test Cases Results View */}
          {!isRunning && runResult && !runResult.compileOutput && runResult.testCases && runResult.testCases.length > 0 && (
            <div className="flex flex-col gap-3">
              {/* Test Case Selection Tabs */}
              <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                {runResult.testCases.map((tc, idx) => (
                  <button
                    key={tc.testCaseId || idx}
                    type="button"
                    onClick={() => setActiveTab(idx)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all ${
                      activeTab === idx
                        ? 'bg-white/10 text-white border border-white/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        tc.passed ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.6)]'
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
                      <span className="font-semibold text-slate-300">Status:</span>
                      <span
                        className={`font-bold ${
                          runResult.testCases[activeTab].passed ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {runResult.testCases[activeTab].status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-slate-400 text-[11px]">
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
                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Input:</span>
                    <pre className="p-2.5 bg-[#0f172a] border border-white/10 rounded text-slate-200 overflow-x-auto whitespace-pre text-[12px]">
                      {runResult.testCases[activeTab].input}
                    </pre>
                  </div>

                  {/* Expected Output Block */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Expected Output:</span>
                    <pre className="p-2.5 bg-[#0f172a] border border-white/10 rounded text-emerald-300/90 overflow-x-auto whitespace-pre text-[12px]">
                      {runResult.testCases[activeTab].expectedOutput}
                    </pre>
                  </div>

                  {/* Your Output Block */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-slate-400 font-sans">Your Output:</span>
                    <pre
                      className={`p-2.5 bg-[#0f172a] border rounded overflow-x-auto whitespace-pre text-[12px] ${
                        runResult.testCases[activeTab].passed
                          ? 'border-emerald-500/30 text-emerald-300'
                          : 'border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {runResult.testCases[activeTab].actualOutput || '(Empty output)'}
                    </pre>
                  </div>

                  {/* Stderr (if any) */}
                  {runResult.testCases[activeTab].stderr && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-rose-400 font-sans">Standard Error:</span>
                      <pre className="p-2.5 bg-rose-950/20 border border-rose-800/30 rounded text-rose-300 overflow-x-auto whitespace-pre-wrap text-[11px]">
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
            <div className="flex flex-col items-center justify-center py-8 text-slate-500 font-sans text-center">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2 opacity-60">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <p className="text-xs">Click <strong className="text-slate-300 font-medium">Run Code</strong> to test your solution against the sample test cases.</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Execution runs securely through Judge0 sandbox.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

