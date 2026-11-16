import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertTriangle, AlertCircle, RefreshCw, Terminal, ArrowRight } from 'lucide-react';
import type { UserSubmission, SubmissionVerdictType } from '../../lib/dashboard';

interface SubmissionsSectionProps {
  submissions: UserSubmission[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSwitchToProblems: () => void;
}

export const SubmissionsSection: React.FC<SubmissionsSectionProps> = ({
  submissions,
  loading,
  error,
  onRetry,
  onSwitchToProblems,
}) => {
  const getVerdictBadge = (verdict: SubmissionVerdictType) => {
    switch (verdict) {
      case 'ACCEPTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/25">
            <CheckCircle2 size={12} strokeWidth={2} />
            <span>Accepted</span>
          </span>
        );
      case 'WRONG_ANSWER':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25">
            <XCircle size={12} strokeWidth={2} />
            <span>Wrong Answer</span>
          </span>
        );
      case 'TIME_LIMIT_EXCEEDED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-amber-400 bg-amber-500/10 border border-amber-500/25">
            <Clock size={12} strokeWidth={2} />
            <span>Time Limit</span>
          </span>
        );
      case 'MEMORY_LIMIT_EXCEEDED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-amber-400 bg-amber-500/10 border border-amber-500/25">
            <AlertTriangle size={12} strokeWidth={2} />
            <span>Memory Limit</span>
          </span>
        );
      case 'COMPILATION_ERROR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25">
            <AlertCircle size={12} strokeWidth={2} />
            <span>Compile Error</span>
          </span>
        );
      case 'RUNTIME_ERROR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-rose-400 bg-rose-500/10 border border-rose-500/25">
            <AlertTriangle size={12} strokeWidth={2} />
            <span>Runtime Error</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium text-[var(--color-text-muted)] bg-[var(--color-surface-raised)] border border-[var(--color-border)]">
            <span>{verdict || 'Unknown'}</span>
          </span>
        );
    }
  };

  const formatDate = (isoString: string) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const formatMemory = (kb: number | null) => {
    if (kb === null || kb === undefined) return '—';
    if (kb >= 1024) {
      return `${(kb / 1024).toFixed(1)} MB`;
    }
    return `${kb} KB`;
  };

  return (
    <div className="space-y-6">
      {/* Header bar / Stats summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
            Submissions History
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs sm:text-sm font-mono">
          <div className="flex items-baseline gap-2">
            <span className="text-[var(--color-text-muted)]">Total Submissions:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : submissions.length}
            </span>
          </div>
          <div className="h-3 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <span className="text-emerald-400">Accepted:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : submissions.filter((s) => s.verdict === 'ACCEPTED').length}
            </span>
          </div>
        </div>
      </div>

      {/* Error state */}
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
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          <div className="divide-y divide-[var(--color-border)] animate-pulse">
            <div className="h-10 bg-[var(--color-surface-raised)] opacity-70" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3.5 gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="h-4 w-8 rounded bg-[var(--color-surface-raised)]" />
                  <div className="h-4 w-40 sm:w-56 rounded bg-[var(--color-surface-raised)]" />
                  <div className="h-4 w-24 rounded bg-[var(--color-surface-raised)] hidden md:block" />
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-5 w-24 rounded-full bg-[var(--color-surface-raised)]" />
                  <div className="h-4 w-28 rounded bg-[var(--color-surface-raised)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submissions Table */}
      {!loading && !error && submissions.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" id="dashboard-submissions-table">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] font-mono text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th scope="col" className="w-16 px-4 py-3 text-center">#</th>
                  <th scope="col" className="px-4 py-3">Problem</th>
                  <th scope="col" className="w-36 px-4 py-3">Verdict</th>
                  <th scope="col" className="w-24 px-4 py-3 font-mono">Language</th>
                  <th scope="col" className="w-24 px-4 py-3 text-center">Tests</th>
                  <th scope="col" className="w-24 px-4 py-3 text-right hidden sm:table-cell">Runtime</th>
                  <th scope="col" className="w-24 px-4 py-3 text-right hidden md:table-cell">Memory</th>
                  <th scope="col" className="w-40 px-4 py-3 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] font-sans">
                {submissions.map((sub) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-[var(--color-surface-hover)] transition-colors group"
                  >
                    <td className="px-4 py-3 text-center font-mono text-xs text-[var(--color-text-muted)]">
                      #{sub.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--color-text)]">
                      {sub.problemSlug ? (
                        <a
                          href={`/problems/${sub.problemSlug}`}
                          className="hover:text-[var(--color-accent)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
                        >
                          {sub.problemTitle || sub.problemSlug}
                        </a>
                      ) : (
                        <span>{sub.problemTitle || 'Problem'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {getVerdictBadge(sub.verdict)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--color-text-muted)] uppercase">
                      {sub.language || '—'}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs text-[var(--color-text)]">
                      {sub.passedCount !== undefined && sub.totalCount !== undefined
                        ? `${sub.passedCount} / ${sub.totalCount}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[var(--color-text-muted)] hidden sm:table-cell">
                      {sub.runtimeMs !== null && sub.runtimeMs !== undefined ? `${sub.runtimeMs} ms` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[var(--color-text-muted)] hidden md:table-cell">
                      {formatMemory(sub.memoryKb)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[var(--color-text-muted)]">
                      {formatDate(sub.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && submissions.length === 0 && (
        <div className="p-10 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center mx-auto">
            <Terminal size={20} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-semibold text-[var(--color-text)]">
            No submissions yet
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm mx-auto">
            You haven't submitted any solutions yet. Head over to the Problems catalog and submit your first challenge!
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onSwitchToProblems}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-xs font-medium transition-colors cursor-pointer"
            >
              <span>Explore Problems</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
