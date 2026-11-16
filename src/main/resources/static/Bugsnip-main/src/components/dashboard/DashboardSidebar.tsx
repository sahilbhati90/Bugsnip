import React from 'react';
import { LayoutDashboard, BookOpen } from 'lucide-react';

export type DashboardSectionId = 'overview' | 'courses';

export interface DashboardNavEntry {
  id: DashboardSectionId;
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}

export const DASHBOARD_NAV_ENTRIES: readonly DashboardNavEntry[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'courses',
    label: 'Courses',
    href: '/dashboard/courses',
    icon: BookOpen,
  },
] as const;

interface DashboardSidebarProps {
  activeSection: DashboardSectionId;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({ activeSection }) => {
  return (
    <>
      {/* Mobile: Horizontally scrollable tab row above content */}
      <div className="md:hidden w-full mb-6 border-b border-[var(--color-border)] overflow-x-auto">
        <nav
          className="flex items-center gap-1.5 pb-2 min-w-max"
          aria-label="Dashboard Mobile Navigation"
        >
          {DASHBOARD_NAV_ENTRIES.map((entry) => {
            const isActive = activeSection === entry.id;
            const Icon = entry.icon;
            return (
              <a
                key={entry.id}
                href={entry.href}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${
                  isActive
                    ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-semibold border border-[var(--color-accent)]/20'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={14} strokeWidth={isActive ? 2 : 1.5} />
                <span>{entry.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      {/* Desktop: Left sidebar (~200px) */}
      <aside
        className="hidden md:block w-48 lg:w-52 shrink-0"
        aria-label="Dashboard Sidebar"
      >
        <div className="sticky top-24 space-y-4">
          <div className="px-3">
            <span className="font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--color-text-muted)]">
              Dashboard
            </span>
          </div>

          <nav className="space-y-1" aria-label="Dashboard Desktop Navigation">
            {DASHBOARD_NAV_ENTRIES.map((entry) => {
              const isActive = activeSection === entry.id;
              const Icon = entry.icon;
              return (
                <a
                  key={entry.id}
                  href={entry.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] ${
                    isActive
                      ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent)] font-semibold'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={16} strokeWidth={isActive ? 2 : 1.5} />
                  <span>{entry.label}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};
