import React, { useState, useEffect } from 'react';
import { ChevronRight, ArrowRight, Coffee, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { JAVA_COURSE_CONTENT } from '../../lib/courseContent';
import { fetchCourseProgress, type LessonProgressOverviewDto } from '../../lib/lessonApi';

export const JavaCourseRoadmap: React.FC = () => {
  const course = JAVA_COURSE_CONTENT;
  const sortedTopics = [...course.topics].sort((a, b) => a.order - b.order);

  const [lessonProgressMap, setLessonProgressMap] = useState<Record<string, LessonProgressOverviewDto>>({});
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchCourseProgress('java')
      .then((res) => {
        const map: Record<string, LessonProgressOverviewDto> = {};
        res.lessons.forEach((l) => {
          map[l.lessonSlug] = l;
        });
        setLessonProgressMap(map);
      })
      .catch((err) => {
        console.warn('Failed to load Java course progress:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Determine the next topic to start or continue
  const firstIncompleteTopic = sortedTopics.find((t) => {
    const prog = lessonProgressMap[t.slug];
    return !prog || prog.status !== 'COMPLETED';
  });
  const continueSlug = firstIncompleteTopic ? firstIncompleteTopic.slug : sortedTopics[0]?.slug || 'introduction';
  const hasStartedAny = Object.values(lessonProgressMap).some(
    (p) => p.status === 'IN_PROGRESS' || p.status === 'COMPLETED'
  );

  return (
    <div className="space-y-8">
      {/* Course Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-mono text-[var(--color-text-muted)] mb-2">
              <Coffee size={12} strokeWidth={1.5} />
              <span>Course Track</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-text)]">
              {course.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border text-[var(--color-text-muted)] bg-[var(--color-surface-raised)] border-[var(--color-border)]">
              {sortedTopics.length} topics
            </span>

            <a
              href={`/dashboard/courses/java/${continueSlug}`}
              className="h-10 px-5 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] text-sm font-medium inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] cursor-pointer"
            >
              <span>{hasStartedAny ? 'Continue course' : 'Start course'}</span>
              <ArrowRight size={15} strokeWidth={1.75} />
            </a>
          </div>
        </div>

        <p className="text-sm text-[var(--color-text-muted)] max-w-2xl leading-relaxed">
          {course.description}
        </p>
      </div>

      {/* Roadmap Section */}
      <div className="space-y-3">
        <div className="px-1 flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
            Course Roadmap
          </h2>
          {loading && (
            <span className="text-xs font-mono text-[var(--color-text-muted)] animate-pulse">
              Syncing progress...
            </span>
          )}
        </div>

        {/* Semantic ordered list of topic rows */}
        <ol className="space-y-3" aria-label="Java course topics">
          {sortedTopics.map((topic) => {
            const prog = lessonProgressMap[topic.slug];
            const isPublished = topic.slug === 'introduction' || topic.slug === 'variables-and-datatypes';
            const isCompleted = prog?.status === 'COMPLETED';
            const isInProgress = prog?.status === 'IN_PROGRESS';
            const percent = prog?.progressPercent || 0;

            return (
              <li key={topic.slug}>
                <a
                  href={`/dashboard/courses/java/${topic.slug}`}
                  className="group flex items-center justify-between p-4 sm:p-5 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-raised)] transition-all focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                >
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                    <span
                      className={`font-mono text-xs font-semibold w-7 h-7 sm:w-8 sm:h-8 rounded-[6px] flex items-center justify-center shrink-0 border ${
                        isCompleted
                          ? 'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]'
                          : isInProgress
                            ? 'border-[var(--color-accent)]/30 bg-[var(--color-accent-subtle)] text-[var(--color-accent)]'
                            : 'bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={15} strokeWidth={2.2} />
                      ) : (
                        String(topic.order).padStart(2, '0')
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[var(--color-text)] transition-colors">
                          {topic.title}
                        </h3>

                        {/* Status Badges */}
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium border border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]">
                            <CheckCircle2 size={11} />
                            <span>Completed</span>
                            {prog.bestAssessmentScore !== undefined && prog.bestAssessmentScore !== null && (
                              <span>• Score: {prog.bestAssessmentScore}/10</span>
                            )}
                          </span>
                        ) : isInProgress ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium border border-[var(--color-accent)]/30 bg-[var(--color-accent-subtle)] text-[var(--color-accent)]">
                            <Clock size={11} />
                            <span>In progress ({percent}%)</span>
                          </span>
                        ) : isPublished ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium border border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-muted)]">
                            <span>Ready to start</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-subtle-aa)]">
                            <Sparkles size={10} />
                            <span>Upcoming</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                        {topic.summary}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 ml-3 text-[var(--color-text-muted)] group-hover:text-[var(--color-text)] transition-colors">
                    <ChevronRight size={16} strokeWidth={1.5} />
                  </div>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};
