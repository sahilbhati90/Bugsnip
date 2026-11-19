import { apiFetch } from './api';

export type ProblemDifficulty = 'ALL' | 'EASY' | 'MEDIUM' | 'HARD';

export interface ProblemSummary {
  id: number;
  slug: string;
  title: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | string;
  tags: string[];
}

export type SubmissionVerdictType =
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
  | 'INTERNAL_ERROR'
  | string;

export interface UserSubmission {
  id: number;
  problemId: number | null;
  problemTitle: string | null;
  problemSlug: string | null;
  language: string;
  verdict: SubmissionVerdictType;
  passedCount: number;
  totalCount: number;
  runtimeMs: number | null;
  memoryKb: number | null;
  createdAt: string;
}

export type DashboardTabId = 'problems' | 'submissions';

export interface DashboardTabDefinition {
  id: DashboardTabId;
  label: string;
  description: string;
}

export const DASHBOARD_TABS: DashboardTabDefinition[] = [
  {
    id: 'problems',
    label: 'Problems',
    description: 'Browse, filter, and solve algorithmic challenges',
  },
  {
    id: 'submissions',
    label: 'Submissions',
    description: 'Track your solution attempts, verdicts, and performance',
  },
];

export async function fetchProblems(): Promise<ProblemSummary[]> {
  return apiFetch<ProblemSummary[]>('/api/problems');
}

export async function fetchUserSubmissions(): Promise<UserSubmission[]> {
  return apiFetch<UserSubmission[]>('/api/submissions');
}

export interface UserLearningProgress {
  solvedCount: number;
  totalCount: number;
  progressPercent: number;
  solvedEasy: number;
  totalEasy: number;
  solvedMedium: number;
  totalMedium: number;
  solvedHard: number;
  totalHard: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  lastAttemptedProblem: {
    slug: string;
    title: string;
    difficulty?: string;
    verdict?: SubmissionVerdictType;
    createdAt?: string;
  } | null;
}

export function computeLearningProgress(
  problems: ProblemSummary[],
  submissions: UserSubmission[]
): UserLearningProgress {
  const problemsBySlug = new Map<string, ProblemSummary>();
  let totalEasy = 0;
  let totalMedium = 0;
  let totalHard = 0;

  for (const p of problems) {
    if (p.slug) {
      problemsBySlug.set(p.slug, p);
      const diff = p.difficulty?.toUpperCase();
      if (diff === 'EASY') totalEasy++;
      else if (diff === 'MEDIUM') totalMedium++;
      else if (diff === 'HARD') totalHard++;
    }
  }

  const solvedSlugs = new Set<string>();
  let acceptedSubmissions = 0;

  for (const s of submissions) {
    if (s.verdict === 'ACCEPTED') {
      acceptedSubmissions++;
      if (s.problemSlug) {
        solvedSlugs.add(s.problemSlug);
      }
    }
  }

  let solvedEasy = 0;
  let solvedMedium = 0;
  let solvedHard = 0;

  for (const slug of solvedSlugs) {
    const prob = problemsBySlug.get(slug);
    if (prob) {
      const diff = prob.difficulty?.toUpperCase();
      if (diff === 'EASY') solvedEasy++;
      else if (diff === 'MEDIUM') solvedMedium++;
      else if (diff === 'HARD') solvedHard++;
    }
  }

  const totalCount = problems.length;
  const solvedCount = solvedSlugs.size;
  const progressPercent = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  let lastAttemptedProblem: UserLearningProgress['lastAttemptedProblem'] = null;
  if (submissions.length > 0) {
    const lastSub = submissions[0];
    if (lastSub.problemSlug) {
      const matchingProblem = problemsBySlug.get(lastSub.problemSlug);
      lastAttemptedProblem = {
        slug: lastSub.problemSlug,
        title: lastSub.problemTitle || matchingProblem?.title || lastSub.problemSlug,
        difficulty: matchingProblem?.difficulty,
        verdict: lastSub.verdict,
        createdAt: lastSub.createdAt,
      };
    }
  }

  return {
    solvedCount,
    totalCount,
    progressPercent,
    solvedEasy,
    totalEasy,
    solvedMedium,
    totalMedium,
    solvedHard,
    totalHard,
    totalSubmissions: submissions.length,
    acceptedSubmissions,
    lastAttemptedProblem,
  };
}
