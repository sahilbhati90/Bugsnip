import React, { useState, useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Concept, ConceptStatus } from './types';

interface ConceptsSidebarProps {
  concepts: Concept[];
  activeConceptId: string;
  conceptStatuses: Record<string, ConceptStatus>;
  onSelectConcept: (conceptId: string) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const SESSION_KEY = 'bugsnip_lesson_sidebar_collapsed';

export const ConceptsSidebar: React.FC<ConceptsSidebarProps> = ({
  concepts,
  activeConceptId,
  conceptStatuses,
  onSelectConcept,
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

  const renderConceptList = (inDrawer = false) => (
    <div className="space-y-1">
      {concepts.map((concept, index) => {
        const isCurrent = concept.id === activeConceptId;
        const status = conceptStatuses[concept.id] || 'not_started';
        const isDone = status === 'done';

        return (
          <button
            key={concept.id}
            type="button"
            onClick={() => {
              onSelectConcept(concept.id);
              if (inDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-control)] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${
              isCurrent
                ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-medium border border-[var(--color-accent)]/20'
                : 'hover:bg-[var(--color-surface-hover)] border border-transparent text-[var(--color-text)]'
            }`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            {/* Concept Number / Status Icon */}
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

            {/* Concept Title & State Label */}
            {(!isCollapsed || inDrawer) && (
              <div className="min-w-0 flex-1">
                <div className="text-xs truncate">{concept.title}</div>
                <div className="text-[10px] font-mono capitalize text-[var(--color-text-subtle-aa)]">
                  {isCurrent ? 'In progress' : isDone ? 'Done' : 'Not started'}
                </div>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-all duration-200 shrink-0 select-none ${
          isCollapsed ? 'w-16' : 'w-60'
        }`}
        aria-label="Concepts Navigation"
      >
        {/* Sidebar Header */}
        <div className="h-12 border-b border-[var(--color-border)] px-3 flex items-center justify-between shrink-0">
          {!isCollapsed && (
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Concepts
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            className={`p-1 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${
              isCollapsed ? 'mx-auto' : ''
            }`}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand concepts sidebar' : 'Collapse concepts sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight size={15} strokeWidth={1.5} />
            ) : (
              <ChevronLeft size={15} strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Concept Links */}
        <div className="p-2 overflow-y-auto flex-1">{renderConceptList(false)}</div>
      </aside>

      {/* Mobile Drawer (Visible when isMobileOpen) */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Concepts Menu"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          {/* Drawer content */}
          <div className="relative w-4/5 max-w-xs bg-[var(--color-surface)] border-r border-[var(--color-border)] h-full flex flex-col z-10 p-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)] mb-4">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Concepts
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-[var(--radius-control)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                aria-label="Close concepts menu"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">{renderConceptList(true)}</div>
          </div>
        </div>
      )}
    </>
  );
};
