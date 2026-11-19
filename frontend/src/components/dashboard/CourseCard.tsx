import React from 'react';
import { ArrowRight, Code2, Coffee } from 'lucide-react';
import type { CourseConfig } from '../../lib/courses';

interface CourseCardProps {
  course: CourseConfig;
  solvedCount?: number;
  totalCount?: number;
  loading?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  solvedCount = 0,
  totalCount = 0,
  loading = false,
}) => {
  const isAvailable = course.status === 'available';
  const progressPercent = totalCount > 0 ? Math.min(100, Math.round((solvedCount / totalCount) * 100)) : 0;

  const Icon = course.slug === 'java' ? Coffee : Code2;

  return (
    <a
      href={course.href}
      className="group relative flex flex-col justify-between p-5 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] transition-all focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
    >
      <div>
        {/* Top row: Icon + Status badge */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text)] group-hover:text-[var(--color-accent)] transition-colors">
            <Icon size={18} strokeWidth={1.5} />
          </div>

          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
              isAvailable
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                : 'text-[var(--color-text-subtle-aa)] bg-[var(--color-surface-raised)] border-[var(--color-border)]'
            }`}
          >
            {course.badge}
          </span>
        </div>

        {/* Title and Short Description */}
        <h3 className="text-base font-semibold text-[var(--color-text)] mb-1.5 flex items-center gap-1.5">
          <span>{course.title}</span>
          <ArrowRight
            size={14}
            strokeWidth={1.5}
            className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[var(--color-text-muted)] group-hover:text-[var(--color-text)]"
          />
        </h3>
        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">
          {course.shortDescription}
        </p>
      </div>

      {/* Bottom Area: Real progress bar for DSA & Java or topic count/status */}
      <div className="mt-5 pt-3.5 border-t border-[var(--color-border)]">
        {course.slug === 'dsa' || course.slug === 'java' ? (
          <div>
            {loading ? (
              <div className="animate-pulse space-y-2">
                <div className="h-3 w-28 bg-[var(--color-surface-raised)] rounded" />
                <div className="h-1.5 w-full bg-[var(--color-surface-raised)] rounded-full" />
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--color-text-muted)]">
                    {course.slug === 'dsa'
                      ? `Solved ${solvedCount} of ${totalCount} problems`
                      : `Completed ${solvedCount} of ${totalCount} lessons`}
                  </span>
                  <span className="text-[var(--color-text)] font-medium">
                    {progressPercent}%
                  </span>
                </div>
                <div
                  className="w-full h-1.5 rounded-full bg-[var(--color-surface-raised)] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${course.title} progress`}
                >
                  <div
                    className="h-full bg-[var(--color-accent)] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : course.topicCount ? (
          <div className="text-xs font-mono text-[var(--color-text-muted)] flex items-center justify-between">
            <span>Roadmap</span>
            <span>{course.topicCount} topics</span>
          </div>
        ) : (
          <div className="text-xs font-mono text-[var(--color-text-subtle-aa)] flex items-center justify-between">
            <span>Lessons & practice</span>
            <span>Coming soon</span>
          </div>
        )}
      </div>
    </a>
  );
};
