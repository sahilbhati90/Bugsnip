import React, { useMemo } from 'react';
import { Search, ChevronRight, AlertCircle, RefreshCw, X } from 'lucide-react';
import type { ProblemSummary, ProblemDifficulty } from '../../lib/dashboard';

interface ProblemsSectionProps {
  problems: ProblemSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  difficultyFilter: ProblemDifficulty;
  onDifficultyChange: (difficulty: ProblemDifficulty) => void;
}

export const ProblemsSection: React.FC<ProblemsSectionProps> = ({
  problems,
  loading,
  error,
  onRetry,
  searchQuery,
  onSearchChange,
  difficultyFilter,
  onDifficultyChange,
}) => {
  const counts = useMemo(() => {
    const total = problems.length;
    let easy = 0;
    let medium = 0;
    let hard = 0;

    for (const prob of problems) {
      const diff = prob.difficulty?.toUpperCase();
      if (diff === 'EASY') easy++;
      else if (diff === 'MEDIUM') medium++;
      else if (diff === 'HARD') hard++;
    }

    return { total, easy, medium, hard };
  }, [problems]);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems.filter((prob) => {
      const diffMatch =
        difficultyFilter === 'ALL' ||
        prob.difficulty?.toUpperCase() === difficultyFilter;

      if (!diffMatch) return false;

      if (!q) return true;

      const titleMatch = prob.title?.toLowerCase().includes(q);
      const tagMatch = prob.tags?.some((t) => t.toLowerCase().includes(q));
      return Boolean(titleMatch || tagMatch);
    });
  }, [problems, searchQuery, difficultyFilter]);

  const getDifficultyBadgeClasses = (difficulty: string) => {
    switch (difficulty?.toUpperCase()) {
      case 'EASY':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25';
      case 'MEDIUM':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/25';
      case 'HARD':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/25';
      default:
        return 'text-[var(--color-text-muted)] bg-[var(--color-surface-raised)] border-[var(--color-border)]';
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]"
        aria-label="Problem counts summary"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
            Catalog Stats
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm font-mono">
          <div className="flex items-baseline gap-2">
            <span className="text-[var(--color-text-muted)]">Total:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : counts.total}
            </span>
          </div>
          <div className="h-3 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <span className="text-emerald-400">Easy:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : counts.easy}
            </span>
          </div>
          <div className="h-3 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <span className="text-amber-400">Medium:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : counts.medium}
            </span>
          </div>
          <div className="h-3 w-[1px] bg-[var(--color-border)]" aria-hidden="true" />
          <div className="flex items-baseline gap-2">
            <span className="text-rose-400">Hard:</span>
            <span className="font-semibold text-[var(--color-text)]">
              {loading ? '—' : counts.hard}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar: Search input + Difficulty Filter Pills */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            strokeWidth={1.5}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="dashboard-problem-search"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search problems by title or tag..."
            className="w-full h-10 pl-10 pr-9 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] focus:border-[var(--color-accent)] focus:outline-none text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle-aa)] transition-colors"
            aria-label="Search coding problems"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors p-0.5 rounded cursor-pointer"
              aria-label="Clear search"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1.5 p-1 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-border)] shrink-0 overflow-x-auto"
          role="group"
          aria-label="Filter problems by difficulty"
        >
          {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((diff) => {
            const isActive = difficultyFilter === diff;
            return (
              <button
                key={diff}
                type="button"
                onClick={() => onDifficultyChange(diff)}
                className={`px-3 py-1.5 rounded-[calc(var(--radius-control)-2px)] text-xs font-medium font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--color-surface-raised)] text-[var(--color-text)] border border-[var(--color-border-strong)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] border border-transparent'
                }`}
                aria-pressed={isActive}
              >
                {diff === 'ALL' ? 'All' : diff.charAt(0) + diff.slice(1).toLowerCase()}
              </button>
            );
          })}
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

      {/* Loading Skeletons */}
      {loading && !error && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
          <div className="divide-y divide-[var(--color-border)] animate-pulse">
            <div className="h-10 bg-[var(--color-surface-raised)] opacity-70" />
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3.5 gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="h-4 w-6 rounded bg-[var(--color-surface-raised)]" />
                  <div className="h-4 w-48 sm:w-64 rounded bg-[var(--color-surface-raised)]" />
                  <div className="h-4 w-20 rounded bg-[var(--color-surface-raised)] hidden md:block" />
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-5 w-16 rounded-full bg-[var(--color-surface-raised)]" />
                  <div className="h-7 w-20 rounded bg-[var(--color-surface-raised)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Problems Table */}
      {!loading && !error && filteredProblems.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" id="dashboard-problems-table">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-raised)] font-mono text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th scope="col" className="w-12 px-4 py-3 text-center">#</th>
                  <th scope="col" className="px-4 py-3">Title</th>
                  <th scope="col" className="px-4 py-3 hidden md:table-cell">Tags</th>
                  <th scope="col" className="w-28 px-4 py-3">Difficulty</th>
                  <th scope="col" className="w-20 px-4 py-3 text-center hidden sm:table-cell">Status</th>
                  <th scope="col" className="w-24 px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] font-sans">
                {filteredProblems.map((prob) => (
                  <tr
                    key={prob.id}
                    className="hover:bg-[var(--color-surface-hover)] transition-colors group"
                  >
                    <td className="px-4 py-3 text-center font-mono text-xs text-[var(--color-text-muted)]">
                      {prob.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--color-text)]">
                      <a
                        href={`/problems/${prob.slug}`}
                        className="hover:text-[var(--color-accent)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
                      >
                        {prob.title}
                      </a>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        {prob.tags && prob.tags.length > 0 ? (
                          prob.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-[4px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)]"
                            >
                              {tag}
                            </span>
                          ))
                        ) : (
                          <span className="text-[var(--color-text-subtle-aa)] text-xs">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${getDifficultyBadgeClasses(
                          prob.difficulty
                        )}`}
                      >
                        {prob.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center hidden sm:table-cell text-[var(--color-text-subtle-aa)] font-mono text-xs">
                      —
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`/problems/${prob.slug}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                      >
                        <span>Solve</span>
                        <ChevronRight size={13} strokeWidth={1.5} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State when filtered */}
      {!loading && !error && filteredProblems.length === 0 && (
        <div className="p-10 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center justify-center mx-auto">
            <Search size={20} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-semibold text-[var(--color-text)]">
            No matching problems
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm mx-auto">
            No challenges match your search query or difficulty filter. Try clearing filters or using another term.
          </p>
          <div>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onDifficultyChange('ALL');
              }}
              className="inline-flex items-center px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
