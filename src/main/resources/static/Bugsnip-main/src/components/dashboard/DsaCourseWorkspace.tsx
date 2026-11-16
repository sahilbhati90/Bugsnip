import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, Code2, CheckCircle2, Terminal } from 'lucide-react';
import {
  fetchProblems,
  fetchUserSubmissions,
  type ProblemSummary,
  type UserSubmission,
  type ProblemDifficulty,
} from '../../lib/dashboard';
import { ProblemsSection } from './ProblemsSection';
import { SubmissionsSection } from './SubmissionsSection';

type DsaSubTab = 'problems' | 'submissions';

export const DsaCourseWorkspace: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DsaSubTab>('problems');

  // Search and Filter state for Problems tab
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<ProblemDifficulty>('ALL');

  // Problems data state
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [loadingProblems, setLoadingProblems] = useState<boolean>(true);
  const [problemsError, setProblemsError] = useState<string | null>(null);

  // Submissions data state
  const [submissions, setSubmissions] = useState<UserSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState<boolean>(true);
  const [submissionsError, setSubmissionsError] = useState<string | null>(null);

  // Parse URL search parameters on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'submissions' || tabParam === 'problems') {
      setActiveTab(tabParam);
    }

    const qParam = params.get('q');
    if (qParam) {
      setSearchQuery(qParam);
    }

    const diffParam = params.get('difficulty')?.toUpperCase();
    if (diffParam === 'EASY' || diffParam === 'MEDIUM' || diffParam === 'HARD' || diffParam === 'ALL') {
      setDifficultyFilter(diffParam as ProblemDifficulty);
    }
  }, []);

  // Listen to browser back/forward popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'submissions' || tabParam === 'problems') {
        setActiveTab(tabParam);
      } else {
        setActiveTab('problems');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Switch sub-tab and synchronize URL
  const switchTab = useCallback((newTab: DsaSubTab) => {
    setActiveTab(newTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (newTab === 'problems') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', newTab);
      }
      window.history.pushState({}, '', url.toString());
    }
  }, []);

  // Fetch problems catalog
  const loadProblems = useCallback(async () => {
    setLoadingProblems(true);
    setProblemsError(null);
    try {
      const data = await fetchProblems();
      setProblems(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load problems from server.';
      setProblemsError(message);
    } finally {
      setLoadingProblems(false);
    }
  }, []);

  // Fetch user submissions
  const loadSubmissions = useCallback(async () => {
    setLoadingSubmissions(true);
    setSubmissionsError(null);
    try {
      const data = await fetchUserSubmissions();
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load submissions history.';
      setSubmissionsError(message);
    } finally {
      setLoadingSubmissions(false);
    }
  }, []);

  useEffect(() => {
    void loadProblems();
    void loadSubmissions();
  }, [loadProblems, loadSubmissions]);

  return (
    <div className="space-y-6">
      {/* Breadcrumb back to Courses */}
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 text-xs font-mono text-[var(--color-text-muted)]">
          <li>
            <a
              href="/dashboard/courses"
              className="inline-flex items-center gap-1 hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
            >
              <ChevronLeft size={13} strokeWidth={1.5} />
              <span>Courses</span>
            </a>
          </li>
          <li aria-hidden="true" className="text-[var(--color-border-strong)]">/</li>
          <li className="text-[var(--color-text)] font-medium">Data Structures & Algorithms</li>
        </ol>
      </nav>

      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)] mb-2">
              <Terminal size={12} strokeWidth={1.5} />
              <span>Course Track</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
              Data Structures & Algorithms
            </h1>
          </div>

          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border text-emerald-400 bg-emerald-500/10 border-emerald-500/25">
            Available
          </span>
        </div>
        <p className="text-sm text-[var(--color-text-muted)] max-w-2xl">
          Practice data structures, algorithmic problem solving, and multi-language test execution with instant automated feedback.
        </p>
      </div>

      {/* Sub-tabs: Problems (Default) & Submissions */}
      <div className="border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2 -mb-px overflow-x-auto" role="tablist" aria-label="DSA course tabs">
          <button
            type="button"
            role="tab"
            id="tab-problems"
            aria-selected={activeTab === 'problems'}
            aria-controls="panel-problems"
            onClick={() => switchTab('problems')}
            className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'problems'
                ? 'border-[var(--color-accent)] text-[var(--color-text)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border)]'
            }`}
          >
            <Code2 size={16} strokeWidth={activeTab === 'problems' ? 2 : 1.5} />
            <span>Problems</span>
            {problems.length > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-mono leading-none ${
                  activeTab === 'problems'
                    ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]'
                    : 'bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)]'
                }`}
              >
                {problems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            id="tab-submissions"
            aria-selected={activeTab === 'submissions'}
            aria-controls="panel-submissions"
            onClick={() => switchTab('submissions')}
            className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'submissions'
                ? 'border-[var(--color-accent)] text-[var(--color-text)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border)]'
            }`}
          >
            <CheckCircle2 size={16} strokeWidth={activeTab === 'submissions' ? 2 : 1.5} />
            <span>Submissions</span>
            {submissions.length > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-mono leading-none ${
                  activeTab === 'submissions'
                    ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]'
                    : 'bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)]'
                }`}
              >
                {submissions.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Sub-tab Panels */}
      <div className="tab-content focus:outline-none">
        {activeTab === 'problems' && (
          <div role="tabpanel" id="panel-problems" aria-labelledby="tab-problems">
            <ProblemsSection
              problems={problems}
              loading={loadingProblems}
              error={problemsError}
              onRetry={loadProblems}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              difficultyFilter={difficultyFilter}
              onDifficultyChange={setDifficultyFilter}
            />
          </div>
        )}

        {activeTab === 'submissions' && (
          <div role="tabpanel" id="panel-submissions" aria-labelledby="tab-submissions">
            <SubmissionsSection
              submissions={submissions}
              loading={loadingSubmissions}
              error={submissionsError}
              onRetry={loadSubmissions}
              onSwitchToProblems={() => switchTab('problems')}
            />
          </div>
        )}
      </div>
    </div>
  );
};
