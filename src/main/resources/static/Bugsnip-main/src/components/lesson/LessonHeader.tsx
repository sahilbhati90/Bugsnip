import React from 'react';
import { ChevronLeft, Menu, LogOut } from 'lucide-react';

interface LessonHeaderProps {
  courseTitle: string;
  courseHref: string;
  topicTitle: string;
  currentConceptIndex: number;
  totalConcepts: number;
  completedConceptsCount: number;
  onOpenMobileMenu: () => void;
}

export const LessonHeader: React.FC<LessonHeaderProps> = ({
  courseTitle,
  courseHref,
  topicTitle,
  currentConceptIndex,
  totalConcepts,
  completedConceptsCount,
  onOpenMobileMenu,
}) => {
  // Progress ratio based on completed concepts, with partial credit for active concept
  const progressPercent = Math.min(
    100,
    Math.round(
      ((completedConceptsCount + (completedConceptsCount <= currentConceptIndex ? 0.3 : 0)) /
        totalConcepts) *
        100
    )
  );

  return (
    <header className="h-14 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 z-30">
      {/* Left: Mobile menu toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 -ml-1.5 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          aria-label="Open concepts menu"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1 text-xs font-mono text-[var(--color-text-muted)] truncate">
            <li className="hidden sm:inline">
              <a
                href="/dashboard/courses"
                className="hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
              >
                Courses
              </a>
            </li>
            <li aria-hidden="true" className="hidden sm:inline text-[var(--color-border-strong)]">
              /
            </li>
            <li>
              <a
                href={courseHref}
                className="hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
              >
                {courseTitle}
              </a>
            </li>
            <li aria-hidden="true" className="text-[var(--color-border-strong)]">
              /
            </li>
            <li className="text-[var(--color-text)] font-medium truncate">
              {topicTitle}
            </li>
          </ol>
        </nav>
      </div>

      {/* Center: Concept X of 3 + Thin Progress Bar */}
      <div className="flex flex-col items-center justify-center shrink-0 w-32 sm:w-44">
        <div className="text-[11px] font-mono text-[var(--color-text-muted)] mb-1">
          Concept <span className="text-[var(--color-text)] font-semibold">{currentConceptIndex + 1}</span> of{' '}
          <span>{totalConcepts}</span>
        </div>
        <div
          className="w-full h-1 bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Lesson progress"
        >
          <div
            className="h-full bg-[var(--color-accent)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Right: Exit lesson secondary button */}
      <div className="flex items-center gap-2">
        <a
          href={courseHref}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] shrink-0"
        >
          <span className="hidden sm:inline">Exit lesson</span>
          <span className="sm:hidden">Exit</span>
          <LogOut size={13} strokeWidth={1.5} className="text-[var(--color-text-muted)]" />
        </a>
      </div>
    </header>
  );
};
