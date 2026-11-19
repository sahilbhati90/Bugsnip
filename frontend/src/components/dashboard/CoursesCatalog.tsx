import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, AlertCircle, RefreshCw } from 'lucide-react';
import { COURSES } from '../../lib/courses';
import {
  fetchProblems,
  fetchUserSubmissions,
  computeLearningProgress,
  type UserLearningProgress,
} from '../../lib/dashboard';
import { fetchCourseProgress, type CourseProgressResponse } from '../../lib/lessonApi';
import { CourseCard } from './CourseCard';

export const CoursesCatalog: React.FC = () => {
  const [progress, setProgress] = useState<UserLearningProgress | null>(null);
  const [javaProgress, setJavaProgress] = useState<CourseProgressResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [problems, submissions, javaRes] = await Promise.all([
        fetchProblems().catch(() => []),
        fetchUserSubmissions().catch(() => []),
        fetchCourseProgress('java').catch(() => null),
      ]);
      const computed = computeLearningProgress(problems, submissions);
      setProgress(computed);
      if (javaRes) {
        setJavaProgress(javaRes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load courses progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const javaCompletedCount =
    javaProgress?.lessons.filter((l) => l.status === 'COMPLETED').length || 0;
  const javaTotalCount = javaProgress?.lessons.length || 2;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)] mb-2">
          <BookOpen size={12} strokeWidth={1.5} />
          <span>Curricula</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
          Courses
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1 max-w-2xl">
          Explore structured learning paths with hands-on practice, automated test evaluation, and progress tracking.
        </p>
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
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text)] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Grid of Courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {COURSES.map((course) => (
          <CourseCard
            key={course.slug}
            course={course}
            solvedCount={
              course.slug === 'dsa'
                ? progress?.solvedCount ?? 0
                : course.slug === 'java'
                  ? javaCompletedCount
                  : 0
            }
            totalCount={
              course.slug === 'dsa'
                ? progress?.totalCount ?? 0
                : course.slug === 'java'
                  ? javaTotalCount
                  : 0
            }
            loading={loading}
          />
        ))}
      </div>
    </div>
  );
};
