import React from 'react';
import { Menu, LogOut, FastForward, Pause, Play } from 'lucide-react';

interface LessonHeaderProps {
  courseTitle: string;
  courseHref: string;
  topicTitle: string;
  currentSectionIndex: number;
  totalSections: number;
  completedSectionsCount: number;
  isAssessmentActive?: boolean;
  speedWordsPerSec?: number;
  pauseAllAnimations?: boolean;
  canSkip?: boolean;
  onOpenMobileMenu: () => void;
  onChangeSpeed?: (speed: number) => void;
  onTogglePauseAllAnimations?: () => void;
  onSkipCurrentTurn?: () => void;
}

export const LessonHeader: React.FC<LessonHeaderProps> = ({
  courseTitle,
  courseHref,
  topicTitle,
  currentSectionIndex,
  totalSections,
  completedSectionsCount,
  isAssessmentActive = false,
  speedWordsPerSec = 4.5,
  pauseAllAnimations = false,
  canSkip = false,
  onOpenMobileMenu,
  onChangeSpeed,
  onTogglePauseAllAnimations,
  onSkipCurrentTurn,
}) => {
  // Progress ratio based on completed sections
  const progressPercent = isAssessmentActive
    ? 100
    : Math.min(
        100,
        Math.round(
          ((completedSectionsCount + (completedSectionsCount <= currentSectionIndex ? 0.3 : 0)) /
            totalSections) *
            100
        )
      );

  return (
    <header
      data-testid="lesson-header"
      className="h-14 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-30"
    >
      {/* Left: Mobile menu toggle & Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 -ml-1 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1 text-xs font-mono text-[var(--color-text-muted)] truncate">
            <li className="hidden lg:inline">
              <a
                href="/dashboard/courses"
                className="hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded"
              >
                Courses
              </a>
            </li>
            <li aria-hidden="true" className="hidden lg:inline text-[var(--color-border-strong)]">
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
            <li className="text-[var(--color-text)] font-medium truncate max-w-[120px] sm:max-w-[200px]">
              {topicTitle}
            </li>
          </ol>
        </nav>
      </div>

      {/* Center: Section X of N + Thin Progress Bar */}
      <div className="flex flex-col items-center justify-center shrink-0 w-28 sm:w-40">
        <div className="text-[11px] font-mono text-[var(--color-text-muted)] mb-1">
          {isAssessmentActive ? (
            <span className="text-[var(--color-text)] font-semibold">Final assessment</span>
          ) : (
            <>
              Section <span className="text-[var(--color-text)] font-semibold">{currentSectionIndex + 1}</span> of{' '}
              <span>{totalSections}</span>
            </>
          )}
        </div>
        <div
          className="w-full h-1 bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Chapter progress"
        >
          <div
            className="h-full bg-[var(--color-accent)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Right: Controls & Exit lesson */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Speed Controls (Slow: 3wps, Normal: 4.5wps, Fast: 8wps) */}
        {!isAssessmentActive && onChangeSpeed && (
          <div
            className="hidden sm:inline-flex items-center rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-0.5 text-[11px] font-mono"
            role="group"
            aria-label="Pacing speed"
          >
            {[
              { label: 'Slow', val: 3 },
              { label: 'Normal', val: 4.5 },
              { label: 'Fast', val: 8 },
            ].map((spd) => {
              const active = speedWordsPerSec === spd.val;
              return (
                <button
                  key={spd.label}
                  type="button"
                  onClick={() => onChangeSpeed(spd.val)}
                  aria-pressed={active}
                  className={`px-2 py-0.5 rounded-[calc(var(--radius-control)-2px)] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-surface-hover)] border border-[var(--color-border-strong)] text-[var(--color-text)] font-semibold shadow-xs'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {spd.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Global Pause/Play all animations */}
        {!isAssessmentActive && onTogglePauseAllAnimations && (
          <button
            type="button"
            onClick={onTogglePauseAllAnimations}
            aria-pressed={pauseAllAnimations}
            aria-label={pauseAllAnimations ? 'Resume animations' : 'Pause all animations'}
            title={pauseAllAnimations ? 'Resume animations' : 'Pause all animations'}
            className={`inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-[var(--radius-control)] border text-xs font-mono transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer ${
              pauseAllAnimations
                ? 'bg-[var(--color-surface-hover)] border-[var(--color-border-strong)] text-[var(--color-text)]'
                : 'bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            {pauseAllAnimations ? <Play size={12} strokeWidth={1.75} /> : <Pause size={12} strokeWidth={1.75} />}
            <span className="hidden xl:inline">{pauseAllAnimations ? 'Resume animations' : 'Pause all'}</span>
          </button>
        )}

        {/* Instant Skip Current Turn */}
        {canSkip && onSkipCurrentTurn && (
          <button
            type="button"
            onClick={onSkipCurrentTurn}
            aria-label="Skip typing animation"
            title="Skip typing animation"
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-mono text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
          >
            <FastForward size={12} strokeWidth={1.75} />
            <span className="hidden sm:inline">Skip</span>
          </button>
        )}

        {/* Exit lesson secondary button */}
        <a
          href={courseHref}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          title="Exit to course overview"
        >
          <LogOut size={13} strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden md:inline">Exit</span>
        </a>
      </div>
    </header>
  );
};
