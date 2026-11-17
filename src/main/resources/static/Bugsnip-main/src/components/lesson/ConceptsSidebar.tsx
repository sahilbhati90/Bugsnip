import React, { useState, useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, X, Award } from 'lucide-react';
import type { Section, SectionStatus } from '../../types/lesson';

interface SectionsSidebarProps {
  sections: Section[];
  activeSectionId: string;
  sectionStatuses: Record<string, SectionStatus>;
  hasAssessment?: boolean;
  isAssessmentActive?: boolean;
  onSelectSection: (sectionId: string) => void;
  onSelectAssessment?: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const SESSION_KEY = 'bugsnip_lesson_sidebar_collapsed';

export const ConceptsSidebar: React.FC<SectionsSidebarProps> = ({
  sections,
  activeSectionId,
  sectionStatuses,
  hasAssessment = false,
  isAssessmentActive = false,
  onSelectSection,
  onSelectAssessment,
  isMobileOpen,
  onCloseMobile,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Restore collapsed state from sessionStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved !== null) {
      setIsCollapsed(saved === 'true');
    }
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_KEY, String(next));
      }
      return next;
    });
  };

  const renderSectionList = (inDrawer = false) => (
    <div className="space-y-1">
      {sections.map((section, index) => {
        const isCurrent = !isAssessmentActive && section.id === activeSectionId;
        const status = sectionStatuses[section.id] || 'not_started';
        const isDone = status === 'done';

        return (
          <button
            key={section.id}
            type="button"
            title={section.title}
            onClick={() => {
              onSelectSection(section.id);
              if (inDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-control)] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer ${
              isCurrent
                ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-medium border border-[var(--color-accent)]/20'
                : 'hover:bg-[var(--color-surface-hover)] border border-transparent text-[var(--color-text)]'
            }`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            {/* Number / Status Icon */}
            <div
              className={`w-6 h-6 rounded flex items-center justify-center shrink-0 font-mono text-xs border ${
                isCurrent
                  ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)]/30 text-[var(--color-accent)] font-semibold'
                  : isDone
                    ? 'bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                    : 'bg-transparent border-[var(--color-border)] text-[var(--color-text-subtle)]'
              }`}
            >
              {isDone ? (
                <Check size={13} strokeWidth={2.2} className="text-[var(--color-text-muted)]" />
              ) : (
                <span>{String(index + 1).padStart(2, '0')}</span>
              )}
            </div>

            {/* Title & State Label */}
            {(!isCollapsed || inDrawer) && (
              <div className="min-w-0 flex-1">
                <div className="text-xs truncate" title={section.title}>
                  {section.title}
                </div>
                <div className="text-[10px] font-mono capitalize text-[var(--color-text-subtle-aa)]">
                  {isCurrent ? 'In progress' : isDone ? 'Done' : 'Not started'}
                </div>
              </div>
            )}
          </button>
        );
      })}

      {/* Visually Separated Final Assessment Item */}
      {hasAssessment && (
        <div className="pt-2 mt-2 border-t border-[var(--color-border)]">
          <button
            type="button"
            title="Final assessment"
            onClick={() => {
              onSelectAssessment?.();
              if (inDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-control)] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer ${
              isAssessmentActive
                ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-medium border border-[var(--color-accent)]/20'
                : 'hover:bg-[var(--color-surface-hover)] border border-transparent text-[var(--color-text)]'
            }`}
            aria-current={isAssessmentActive ? 'step' : undefined}
          >
            <div
              className={`w-6 h-6 rounded flex items-center justify-center shrink-0 border ${
                isAssessmentActive
                  ? 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)]/30 text-[var(--color-accent)]'
                  : 'bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-text-muted)]'
              }`}
            >
              <Award size={13} />
            </div>

            {(!isCollapsed || inDrawer) && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">Final assessment</div>
                <div className="text-[10px] font-mono text-[var(--color-text-subtle-aa)]">
                  10 questions
                </div>
              </div>
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-all duration-200 shrink-0 select-none ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
        aria-label="Sections Navigation"
      >
        {/* Sidebar Header */}
        <div className="h-12 border-b border-[var(--color-border)] px-3 flex items-center justify-between shrink-0">
          {!isCollapsed && (
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Sections
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            className={`p-1 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer ${
              isCollapsed ? 'mx-auto' : ''
            }`}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sections sidebar' : 'Collapse sections sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight size={15} strokeWidth={1.5} />
            ) : (
              <ChevronLeft size={15} strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Scrollable Section Links */}
        <div className="p-2 overflow-y-auto flex-1">{renderSectionList(false)}</div>
      </aside>

      {/* Mobile Drawer (Visible when isMobileOpen) */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Sections Menu"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-[var(--color-surface)] border-r border-[var(--color-border)] z-10">
            <div className="h-14 border-b border-[var(--color-border)] px-4 flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Sections
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
                aria-label="Close sections menu"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-3 overflow-y-auto flex-1">{renderSectionList(true)}</div>
          </div>
        </div>
      )}
    </>
  );
};
