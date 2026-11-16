import React, { useState, useEffect, useCallback } from 'react';
import { Code2, CheckCircle2, Terminal } from 'lucide-react';
import { resolveAuthState, subscribeAuthState, type AuthSnapshot } from '../../lib/auth';
import {
  fetchProblems,
  fetchUserSubmissions,
  type ProblemSummary,
  type UserSubmission,
  type DashboardTabId,
  type ProblemDifficulty,
} from '../../lib/dashboard';
import { ProblemsSection } from './ProblemsSection';
import { SubmissionsSection } from './SubmissionsSection';

export const DashboardWorkspace: React.FC = () => {
  // Auth state
  const [authSnapshot, setAuthSnapshot] = useState<AuthSnapshot>({
    status: 'loading',
    user: null,
  });

  // Tab state & URL deep linking
  const [activeTab, setActiveTab] = useState<DashboardTabId>('problems');

  // Search & Filter state for Problems tab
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

  // Sync tab change with URL
  const switchTab = useCallback((newTab: DashboardTabId) => {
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

  // Subscribe to auth state
  useEffect(() => {
    const unsubscribe = subscribeAuthState((snapshot) => {
      setAuthSnapshot(snapshot);
    });
    void resolveAuthState();
    return () => unsubscribe();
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

  // Initial data loading
  useEffect(() => {
    void loadProblems();
    void loadSubmissions();
  }, [loadProblems, loadSubmissions]);

  // Tab definitions registry (built to be extensible for overview, tutor, etc.)
  const tabs = [
    {
      id: 'problems' as DashboardTabId,
      label: 'Problems',
      icon: Code2,
      count: problems.length > 0 ? problems.length : undefined,
    },
    {
      id: 'submissions' as DashboardTabId,
      label: 'Submissions',
      icon: CheckCircle2,
      count: submissions.length > 0 ? submissions.length : undefined,
    },
  ];

  const displayName = authSnapshot.user?.name || authSnapshot.user?.email || 'Developer';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Header */}
      <div className="mb-8 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)] mb-2">
              <Terminal size={12} strokeWidth={1.5} />
              <span>Developer Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
              Dashboard
            </h1>
          </div>

          {/* User badge */}
          {authSnapshot.status === 'authenticated' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-mono text-[var(--color-text-muted)]">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Signed in as <strong className="font-semibold text-[var(--color-text)]">{displayName}</strong></span>
            </div>
          )}
        </div>
        <p className="text-sm text-[var(--color-text-muted)] max-w-2xl">
          Practice algorithmic coding challenges, track submissions, and monitor your progress.
        </p>
      </div>

      {/* Extensible Section Switcher (Tabs) */}
      <div className="mb-6 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2 -mb-px overflow-x-auto" role="tablist" aria-label="Dashboard sections">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => switchTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 border-b-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-[var(--color-accent)] text-[var(--color-text)] font-semibold'
                    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border)]'
                }`}
              >
                <Icon size={16} strokeWidth={isActive ? 2 : 1.5} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-mono leading-none ${
                      isActive
                        ? 'bg-[var(--color-accent)] text-[var(--color-on-accent)]'
                        : 'bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Panel */}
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
