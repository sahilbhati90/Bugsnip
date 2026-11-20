import type { OpenQuestion } from '../../../types/lesson';

export interface EvaluationResult {
  verdict: 'self-check' | 'correct' | 'incorrect';
  feedback?: string;
}

export interface TutorBackend {
  answerDoubt(sectionId: string, text: string): Promise<string> | string;
  evaluateOpenAnswer(
    question: OpenQuestion,
    answer: string,
    attemptNumber: number
  ): Promise<EvaluationResult> | EvaluationResult;
}

/**
 * Tutor backend seam interface.
 *
 * NOTE (Phase 4a):
 * In Phase 4a, student open-question answers are evaluated via the backend REST API
 * (POST /api/lessons/{lessonSlug}/checkpoints/{checkpointId}/answer), which executes
 * heuristic pre-checks and the backend CheckpointAssessor seam.
 *
 * This frontend seam remains available for offline simulation, unit testing, and Phase 5
 * client-side doubt dispatch.
 */
export class ScriptedTutorBackend implements TutorBackend {
  answerDoubt(_sectionId: string, _text: string): string {
    return 'Free-form doubts will be answered by the AI tutor in a later version. I have saved your question.';
  }

  evaluateOpenAnswer(
    _question: OpenQuestion,
    _answer: string,
    _attemptNumber: number
  ): EvaluationResult {
    return { verdict: 'self-check' };
  }
}

export const defaultTutorBackend: TutorBackend = new ScriptedTutorBackend();
