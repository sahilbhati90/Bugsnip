import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  Code2,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { resolveAuthState, subscribeAuthState, type AuthSnapshot } from '../../lib/auth';
import { COURSES } from '../../lib/courses';
import {
  fetchProblems,
  fetchUserSubmissions,
  computeLearningProgress,
  type UserLearningProgress,
  type UserSubmission,
} from '../../lib/dashboard';
import { CourseCard } from './CourseCard';

export const OverviewWorkspace: React.FC = () => {
  const [authSnapshot, setAuthSnapshot] = useState<AuthSnapshot>({
    status: 'loading',
    user: null,
  });

  const [progress, setProgress] = useState<UserLearningProgress | null>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<UserSubmission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((snapshot) => {
      setAuthSnapshot(snapshot);
    });
    void resolveAuthState();
    return () => unsubscribe();
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [problems, submissions] = await Promise.all([
        fetchProblems().catch(() => []),
        fetchUserSubmissions().catch(() => []),
      ]);
      const computed = computeLearningProgress(problems, submissions);
      setProgress(computed);
      setRecentSubmissions(submissions.slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Extract first name safely from user name or email
  const fullName = authSnapshot.user?.name || authSnapshot.user?.email || 'Developer';
  const firstName = fullName.split(' ')[0] || 'Developer';

  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return '—';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return isoString;
    }
  };

  const hasSubmissions = progress && progress.totalSubmissions > 0;
  const lastProblem = progress?.lastAttemptedProblem;

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
          Welcome back, {firstName}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Here is your learning overview, recent activity, and practice progress.
        </p>
      </div>

      {/* Error state banner */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-rose-500/30 text-sm"
        >
          <div className="flex items-center gap-3">
            <AlertCircle size={18} strokeWidth={1.5} className="text-rose-400 shrink-0" />
            <span className="text-[var(--color-text)]">{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Continue Learning Card */}
      <div className="p-5 sm:p-6 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--color-text-muted)]">
              Continue Learning
            </span>
            {loading ? (
              <div className="animate-pulse space-y-2 pt-1">
                <div className="h-5 w-48 bg-[var(--color-surface-raised)] rounded" />
                <div className="h-4 w-72 bg-[var(--color-surface-raised)] rounded" />
              </div>
            ) : hasSubmissions && lastProblem ? (
              <div>
                <h3 className="text-lg font-semibold text-[var(--color-text)]">
                  {lastProblem.title}
                </h3>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[var(--color-text-muted)] font-mono">
                  {lastProblem.difficulty && (
                    <span className="px-2 py-0.5 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
                      {lastProblem.difficulty}
                    </span>
                  )}
                  <span>Last active: {formatRelativeTime(lastProblem.createdAt)}</span>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-base font-semibold text-[var(--color-text)]">
                  Ready to start your coding journey?
                </h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
                  Pick your first challenge in the Data Structures & Algorithms course to begin tracking your progress.
                </p>
              </div>
            )}
          </div>

          <div className="shrink-0 pt-2 sm:pt-0">
            {hasSubmissions && lastProblem ? (
              <a
                href={`/problems/${lastProblem.slug}`}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
              >
                <span>Resume</span>
                <ArrowRight size={15} strokeWidth={1.75} />
              </a>
            ) : (
              <a
                href="/dashboard/courses/dsa"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
              >
                <span>Start your first problem</span>
                <ArrowRight size={15} strokeWidth={1.75} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Real Stats Cards (No placeholders, streaks, or fake metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Problems Solved */}
        <div className="p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--color-text-muted)] uppercase tracking-wider">
            <span>Problems Solved</span>
            <Code2 size={15} strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-semibold text-[var(--color-text)] font-mono">
            {loading ? '—' : `${progress?.solvedCount ?? 0} / ${progress?.totalCount ?? 0}`}
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--color-surface-raised)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-accent)] transition-all duration-300"
              style={{ width: `${progress?.progressPercent ?? 0}%` }}
            />
          </div>
          <div className="text-[11px] font-mono text-[var(--color-text-muted)]">
            {loading ? '—' : `${progress?.progressPercent ?? 0}% completed`}
          </div>
        </div>

        {/* Difficulty Breakdown */}
        <div className="p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--color-text-muted)] uppercase tracking-wider">
            <span>Difficulty Solved</span>
            <Sparkles size={15} strokeWidth={1.5} />
          </div>
          <div className="flex items-center justify-between pt-1 text-xs font-mono">
            <div>
              <span className="text-emerald-400 font-semibold block">
                {loading ? '—' : `${progress?.solvedEasy ?? 0}/${progress?.totalEasy ?? 0}`}
              </span>
              <span className="text-[var(--color-text-muted)] text-[10px]">Easy</span>
            </div>
            <div className="h-6 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
            <div>
              <span className="text-amber-400 font-semibold block">
                {loading ? '—' : `${progress?.solvedMedium ?? 0}/${progress?.totalMedium ?? 0}`}
              </span>
              <span className="text-[var(--color-text-muted)] text-[10px]">Medium</span>
            </div>
            <div className="h-6 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
            <div>
              <span className="text-rose-400 font-semibold block">
                {loading ? '—' : `${progress?.solvedHard ?? 0}/${progress?.totalHard ?? 0}`}
              </span>
              <span className="text-[var(--color-text-muted)] text-[10px]">Hard</span>
            </div>
          </div>
        </div>

        {/* Total Submissions */}
        <div className="p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--color-text-muted)] uppercase tracking-wider">
            <span>Total Submissions</span>
            <CheckCircle2 size={15} strokeWidth={1.5} />
          </div>
          <div className="text-2xl font-semibold text-[var(--color-text)] font-mono">
            {loading ? '—' : progress?.totalSubmissions ?? 0}
          </div>
          <div className="text-[11px] font-mono text-[var(--color-text-muted)]">
            {loading ? '—' : `${progress?.acceptedSubmissions ?? 0} accepted solutions`}
          </div>
        </div>
      </div>

      {/* Your Courses Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            Your Courses
          </h2>
          <a
            href="/dashboard/courses"
            className="text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight size={12} strokeWidth={1.5} />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COURSES.map((course) => (
            <CourseCard
              key={course.slug}
              course={course}
              solvedCount={course.slug === 'dsa' ? progress?.solvedCount ?? 0 : 0}
              totalCount={course.slug === 'dsa' ? progress?.totalCount ?? 0 : 0}
              loading={loading}
            />
          ))}
        </div>
      </div>

      {/* Recent Submissions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            Recent Submissions
          </h2>
          {recentSubmissions.length > 0 && (
            <a
              href="/dashboard/courses/dsa?tab=submissions"
              className="text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight size={12} strokeWidth={1.5} />
            </a>
          )}
        </div>

        {loading ? (
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 bg-[var(--color-surface-raised)] rounded" />
              ))}
            </div>
          </div>
        ) : recentSubmissions.length > 0 ? (
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
            <div className="divide-y divide-[var(--color-border)]">
              {recentSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between px-4 py-3 hover:bg-[var(--color-surface-hover)] transition-colors text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[var(--color-text-muted)] w-10">
                      #{sub.id}
                    </span>
                    <a
                      href={`/problems/${sub.problemSlug}`}
                      className="font-medium text-[var(--color-text)] hover:text-[var(--color-accent)] transition-colors"
                    >
                      {sub.problemTitle || sub.problemSlug}
                    </a>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                        sub.verdict === 'ACCEPTED'
                          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                          : 'text-rose-400 bg-rose-500/10 border-rose-500/25'
                      }`}
                    >
                      {sub.verdict === 'ACCEPTED' ? 'Accepted' : sub.verdict}
                    </span>
                    <span className="text-xs font-mono text-[var(--color-text-muted)] hidden sm:inline">
                      {formatRelativeTime(sub.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-8 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-2">
            <div className="w-10 h-10 rounded-lg bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center mx-auto">
              <Clock size={18} strokeWidth={1.5} />
            </div>
            <p className="text-sm font-medium text-[var(--color-text)]">
              No recent submissions
            </p>
            <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto">
              When you submit solutions in the DSA course, your latest results and performance metrics will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
