import { apiFetch, getApiBaseUrl } from './api';

// ==========================================
// Type Definitions
// ==========================================

export interface LessonSummaryResponse {
  slug: string;
  title: string;
  displayOrder: number;
  sectionCount: number;
}

export interface CourseOutlineResponse {
  slug: string;
  title: string;
  description: string;
  displayOrder: number;
  lessons: LessonSummaryResponse[];
}

export interface SectionSummaryResponse {
  sectionOrder: number;
  slug: string;
  title: string;
}

export interface LessonOutlineResponse {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  displayOrder: number;
  contentVersion: string;
  hasAssessment: boolean;
  sections: SectionSummaryResponse[];
}

export interface BackendNodeBase {
  id: string;
  type: 'message' | 'visual' | 'media' | 'checkpoint' | 'question_mcq' | 'doubt_gate';
}

export interface MessageNode extends BackendNodeBase {
  type: 'message';
  text: string;
  content?: string;
  speaker?: 'tutor' | 'takeaway' | string;
  media?: {
    type?: 'image' | 'video';
    src: string;
    alt?: string;
    caption?: string;
    width?: number;
    height?: number;
  };
  layout?: 'right' | 'left';
  pauseAfterMs?: number;
}

export interface VisualNode extends BackendNodeBase {
  type: 'visual';
  visualType: string;
  autoplay?: boolean;
  props?: Record<string, any>;
  data?: Record<string, any>;
  title?: string;
  caption?: string;
  alt?: string;
}

export interface MediaNode extends BackendNodeBase {
  type: 'media';
  mediaType: 'image' | 'video' | 'audio';
  url: string;
  caption?: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface CheckpointNode extends BackendNodeBase {
  type: 'checkpoint';
  prompt: string;
  conceptTag?: string;
  minAnswerLength?: number;
  maxFollowups?: number;
}

export interface McqOption {
  id: string;
  text: string;
}

export interface McqNode extends BackendNodeBase {
  type: 'question_mcq';
  prompt: string;
  options: McqOption[];
}

export interface DoubtChip {
  id: string;
  label: string;
}

export interface DoubtGateNode extends BackendNodeBase {
  type: 'doubt_gate';
  nextLabel?: string;
  maxTurns?: number;
  chips: DoubtChip[];
}

export type BackendLessonNode =
  | MessageNode
  | VisualNode
  | MediaNode
  | CheckpointNode
  | McqNode
  | DoubtGateNode;

export interface LessonSectionDetailResponse {
  lessonSlug: string;
  sectionOrder: number;
  slug: string;
  title: string;
  nodes: BackendLessonNode[];
}

export interface CheckpointStateDto {
  checkpointId: string;
  attempted: boolean;
  revealed: boolean;
  hintsUsed: number;
}

export interface AssessmentSummaryDto {
  score: number;
  total: number;
  passed: boolean;
  band: string;
  createdAt: string;
}

export interface LessonProgressResponse {
  lessonSlug: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  currentSectionOrder: number;
  currentNodeId: string | null;
  contentVersion?: string;
  completedSections: number[];
  checkpoints: Record<string, CheckpointStateDto>;
  latestAssessment?: AssessmentSummaryDto;
  bestAssessment?: AssessmentSummaryDto;
  completedAt?: string;
  updatedAt?: string;
}

export interface AnswerCheckResponse {
  questionId: string;
  correct: boolean;
  explanation?: string;
  attempts?: number;
  correctOptionId?: string;
  revealed?: boolean;
}

export interface DoubtAnswerResponse {
  chipId: string;
  answer: string;
}

export interface RubricItemDto {
  id: string;
  text: string;
}

export interface CheckpointRevealResponse {
  checkpointId: string;
  rubric?: Array<{ id: string; text: string } | string>;
  rubricItems?: RubricItemDto[];
  whyItMatters?: string;
  followUp?: string;
  modelAnswer?: string;
}

export interface CheckpointHintsResponse {
  checkpointId: string;
  hints: string[];
}

export interface CheckpointAnswerResponse {
  status: 'NUDGE' | 'SELF_CHECK' | 'ASSESSED';
  message?: string | null;
  rubric?: Array<{ id: string; text: string } | string> | null;
  results?: Array<{ rubricId: string; met: boolean }> | null;
  feedback?: string | null;
  whyItMatters?: string | null;
  followUp?: string | null;
  attempt?: {
    attemptNumber: number;
    revealed: boolean;
    answered: boolean;
  } | null;
}

export interface AssessmentQuestionOption {
  id: string;
  text: string;
}

export interface AssessmentQuestion {
  id: string;
  type: string;
  conceptTag: string;
  prompt: string;
  options: AssessmentQuestionOption[];
}

export interface AssessmentBand {
  min: number;
  label: string;
}

export interface AssessmentResponse {
  id: string;
  title: string;
  passScore: number;
  rules: string[];
  bands: AssessmentBand[];
  questions: AssessmentQuestion[];
}

export interface AssessmentQuestionResult {
  questionId: string;
  correct: boolean;
  selectedOptionId: string;
  explanation: string;
}

export interface AssessmentSubmitResponse {
  score: number;
  totalQuestions: number;
  passed: boolean;
  band: any;
  results: AssessmentQuestionResult[];
}

export interface LessonProgressOverviewDto {
  lessonSlug: string;
  title: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  progressPercent: number;
  completedSections: number;
  totalSections: number;
  latestAssessmentScore?: number;
  bestAssessmentScore?: number;
}

export interface CourseProgressResponse {
  courseSlug: string;
  lessons: LessonProgressOverviewDto[];
}

// ==========================================
// In-Memory Caches
// ==========================================

const sectionCache = new Map<string, LessonSectionDetailResponse>();
const doubtCache = new Map<string, DoubtAnswerResponse>();
const assessmentCache = new Map<string, AssessmentResponse>();

export function clearLessonApiCache(): void {
  sectionCache.clear();
  doubtCache.clear();
  assessmentCache.clear();
}

// ==========================================
// API Methods
// ==========================================

/**
 * Fetch course outline with lessons list and section counts.
 */
export async function fetchCourseOutline(courseSlug: string): Promise<CourseOutlineResponse> {
  return apiFetch<CourseOutlineResponse>(`/api/courses/${courseSlug}`);
}

/**
 * Fetch lesson outline with section list and assessment flag.
 */
export async function fetchLessonOutline(
  courseSlug: string,
  lessonSlug: string
): Promise<LessonOutlineResponse> {
  return apiFetch<LessonOutlineResponse>(`/api/courses/${courseSlug}/lessons/${lessonSlug}`);
}

/**
 * Runtime validation and safe normalization of backend lesson nodes.
 * Logs clear diagnostic messages identifying section and node id, and substitutes safely
 * to prevent uncaught runtime errors from breaking the lesson player UI.
 */
export function validateAndSanitizeNode(
  raw: any,
  sectionSlugOrOrder: string | number
): BackendLessonNode | null {
  if (!raw || typeof raw !== 'object') {
    console.error(`[lessonApi] Section ${sectionSlugOrOrder}: Invalid non-object node encountered`, raw);
    return null;
  }

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `fallback-node-${Date.now()}`;
  const type = raw.type;

  switch (type) {
    case 'message': {
      const text = typeof raw.text === 'string' ? raw.text : typeof raw.content === 'string' ? raw.content : '';
      if (!text && !raw.media) {
        console.error(`[lessonApi] Section ${sectionSlugOrOrder}, Node ${id} (type: message): Missing text content.`);
      }
      return {
        id,
        type: 'message',
        text: text || '',
        content: text || '',
        speaker: raw.speaker || 'tutor',
        media: raw.media,
        layout: raw.layout,
        pauseAfterMs: typeof raw.pauseAfterMs === 'number' ? raw.pauseAfterMs : undefined,
      };
    }
    case 'visual': {
      const visualType = raw.visualType || raw.visual || 'unknown';
      if (!raw.visualType && !raw.visual) {
        console.error(`[lessonApi] Section ${sectionSlugOrOrder}, Node ${id} (type: visual): Missing visualType.`);
      }
      const props = raw.props || raw.data || {};
      return {
        id,
        type: 'visual',
        visualType,
        props,
        data: props,
        title: raw.title,
        caption: raw.caption,
        alt: raw.alt,
      };
    }
    case 'checkpoint': {
      if (!raw.prompt) {
        console.error(`[lessonApi] Section ${sectionSlugOrOrder}, Node ${id} (type: checkpoint): Missing prompt.`);
      }
      return {
        id,
        type: 'checkpoint',
        prompt: raw.prompt || 'Checkpoint question',
        conceptTag: raw.conceptTag,
        minAnswerLength: raw.minAnswerLength,
        maxFollowups: raw.maxFollowups,
      };
    }
    case 'question_mcq': {
      if (!raw.prompt || !Array.isArray(raw.options)) {
        console.error(`[lessonApi] Section ${sectionSlugOrOrder}, Node ${id} (type: question_mcq): Missing prompt or options.`);
      }
      return {
        id,
        type: 'question_mcq',
        prompt: raw.prompt || 'Choose the correct option:',
        options: Array.isArray(raw.options)
          ? raw.options.map((opt: any) => ({
              id: String(opt.id),
              text: String(opt.text || ''),
            }))
          : [],
      };
    }
    case 'doubt_gate': {
      return {
        id,
        type: 'doubt_gate',
        nextLabel: raw.nextLabel,
        maxTurns: raw.maxTurns,
        chips: Array.isArray(raw.chips)
          ? raw.chips.map((c: any) => ({
              id: String(c.id),
              label: String(c.label || c.question || ''),
            }))
          : [],
      };
    }
    case 'media': {
      return {
        id,
        type: 'media',
        mediaType: raw.mediaType || 'image',
        url: raw.url || raw.src || '',
        caption: raw.caption,
        alt: raw.alt || '',
        width: raw.width,
        height: raw.height,
      };
    }
    default: {
      console.warn(`[lessonApi] Section ${sectionSlugOrOrder}, Node ${id}: Unknown node type "${type}". Skipping safely.`);
      return null;
    }
  }
}

/**
 * Fetch a single section's details including sanitized nodes.
 * Caches responses in memory to prevent duplicate requests when navigating back and forth.
 */
export async function fetchSectionDetail(
  lessonSlug: string,
  sectionOrder: number,
  bypassCache = false
): Promise<LessonSectionDetailResponse> {
  const cacheKey = `${lessonSlug}:${sectionOrder}`;
  if (!bypassCache && sectionCache.has(cacheKey)) {
    return sectionCache.get(cacheKey)!;
  }

  const raw = await apiFetch<LessonSectionDetailResponse>(
    `/api/lessons/${lessonSlug}/sections/${sectionOrder}`
  );

  // Runtime validation and safe normalization of all nodes
  const validatedNodes: BackendLessonNode[] = [];
  if (Array.isArray(raw.nodes)) {
    for (const node of raw.nodes) {
      const sanitized = validateAndSanitizeNode(node, raw.slug || sectionOrder);
      if (sanitized) {
        validatedNodes.push(sanitized);
      }
    }
  }

  const res: LessonSectionDetailResponse = {
    ...raw,
    nodes: validatedNodes,
  };

  sectionCache.set(cacheKey, res);
  return res;
}

/**
 * Fetch user progress for a lesson.
 */
export async function fetchLessonProgress(lessonSlug: string): Promise<LessonProgressResponse> {
  return apiFetch<LessonProgressResponse>(`/api/lessons/${lessonSlug}/progress`);
}

/**
 * Update user progress (current section and node) idempotently.
 */
export async function updateLessonProgress(
  lessonSlug: string,
  sectionOrder: number,
  nodeId: string
): Promise<LessonProgressResponse> {
  return apiFetch<LessonProgressResponse>(`/api/lessons/${lessonSlug}/progress`, {
    method: 'PUT',
    body: JSON.stringify({ sectionOrder, nodeId }),
  });
}

/**
 * Fire-and-forget beacon/keepalive to save progress when the user leaves the page or unloads.
 */
export function saveProgressBeacon(
  lessonSlug: string,
  sectionOrder: number,
  nodeId: string
): void {
  if (typeof window === 'undefined') return;
  if (!lessonSlug || !sectionOrder || !nodeId) return;

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/api/lessons/${lessonSlug}/progress`;
  const body = JSON.stringify({ sectionOrder, nodeId });

  try {
    if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon(url, blob);
      if (sent) return;
    }
  } catch {}

  // Fallback to fetch with keepalive: true
  try {
    fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
      credentials: 'include',
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

/**
 * Mark a section completed.
 */
export async function completeSection(
  lessonSlug: string,
  sectionOrder: number
): Promise<LessonProgressResponse> {
  return apiFetch<LessonProgressResponse>(
    `/api/lessons/${lessonSlug}/sections/${sectionOrder}/complete`,
    {
      method: 'POST',
    }
  );
}

/**
 * Check MCQ answer with attempt tracking and Show Answer fallback.
 */
export async function checkMcqAnswer(
  lessonSlug: string,
  questionId: string,
  optionId: string | null,
  showAnswer = false
): Promise<AnswerCheckResponse> {
  return apiFetch<AnswerCheckResponse>(
    `/api/lessons/${lessonSlug}/mcq/${questionId}/check`,
    {
      method: 'POST',
      body: JSON.stringify({
        optionId: optionId || undefined,
        showAnswer,
      }),
    }
  );
}

/**
 * Fetch scripted doubt answer by chip ID.
 */
export async function fetchDoubtAnswer(
  lessonSlug: string,
  chipId: string,
  bypassCache = false
): Promise<DoubtAnswerResponse> {
  const cacheKey = `${lessonSlug}:${chipId}`;
  if (!bypassCache && doubtCache.has(cacheKey)) {
    return doubtCache.get(cacheKey)!;
  }

  const res = await apiFetch<DoubtAnswerResponse>(
    `/api/lessons/${lessonSlug}/doubts/${chipId}`
  );
  doubtCache.set(cacheKey, res);
  return res;
}

/**
 * Reveal checkpoint rubric items and whyItMatters.
 */
export async function revealCheckpoint(
  lessonSlug: string,
  checkpointId: string
): Promise<CheckpointRevealResponse> {
  return apiFetch<CheckpointRevealResponse>(
    `/api/lessons/${lessonSlug}/checkpoints/${checkpointId}/reveal`
  );
}

/**
 * Submit answer for open checkpoint evaluation.
 * Evaluates via pre-check heuristic and assessor seam (NUDGE, SELF_CHECK, or ASSESSED).
 */
export async function answerCheckpoint(
  lessonSlug: string,
  checkpointId: string,
  answer: string
): Promise<CheckpointAnswerResponse> {
  return apiFetch<CheckpointAnswerResponse>(
    `/api/lessons/${lessonSlug}/checkpoints/${checkpointId}/answer`,
    {
      method: 'POST',
      body: JSON.stringify({ answer }),
    }
  );
}

/**
 * Fetch sequential hints for a checkpoint.
 */
export async function fetchCheckpointHints(
  lessonSlug: string,
  checkpointId: string
): Promise<CheckpointHintsResponse> {
  return apiFetch<CheckpointHintsResponse>(
    `/api/lessons/${lessonSlug}/checkpoints/${checkpointId}/hints`
  );
}

/**
 * Fetch sanitized assessment questions.
 */
export async function fetchAssessment(
  lessonSlug: string,
  bypassCache = false
): Promise<AssessmentResponse> {
  if (!bypassCache && assessmentCache.has(lessonSlug)) {
    return assessmentCache.get(lessonSlug)!;
  }

  const res = await apiFetch<AssessmentResponse>(`/api/lessons/${lessonSlug}/assessment`);
  assessmentCache.set(lessonSlug, res);
  return res;
}

/**
 * Check answer for an assessment question.
 */
export async function checkAssessmentQuestion(
  lessonSlug: string,
  questionId: string,
  optionId: string
): Promise<AnswerCheckResponse> {
  return apiFetch<AnswerCheckResponse>(
    `/api/lessons/${lessonSlug}/assessment/${questionId}/check`,
    {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }
  );
}

/**
 * Submit all assessment answers for final scoring.
 */
export async function submitAssessment(
  lessonSlug: string,
  answers: Record<string, string>
): Promise<AssessmentSubmitResponse> {
  return apiFetch<AssessmentSubmitResponse>(
    `/api/lessons/${lessonSlug}/assessment/submit`,
    {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }
  );
}

/**
 * Fetch progress overview for all lessons in a course.
 */
export async function fetchCourseProgress(
  courseSlug: string
): Promise<CourseProgressResponse> {
  return apiFetch<CourseProgressResponse>(`/api/progress/courses/${courseSlug}`);
}
