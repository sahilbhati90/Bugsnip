export type ProgressEventType =
  | 'section_started'
  | 'question_answered'
  | 'doubt_asked'
  | 'section_completed'
  | 'assessment_completed';

export interface SectionStartedPayload {
  sectionId: string;
}

export interface QuestionAnsweredPayload {
  questionId: string;
  conceptTag: string;
  correct?: boolean;
  attempts: number;
  selfAssessed?: boolean;
}

export interface DoubtAskedPayload {
  sectionId: string;
  question: string;
  source: 'chip' | 'free';
}

export interface SectionCompletedPayload {
  sectionId: string;
}

export interface AssessmentCompletedPayload {
  score: number;
  total: number;
  passed: boolean;
  band: string;
  missedQuestionIds: string[];
}

export type ProgressPayloadMap = {
  section_started: SectionStartedPayload;
  question_answered: QuestionAnsweredPayload;
  doubt_asked: DoubtAskedPayload;
  section_completed: SectionCompletedPayload;
  assessment_completed: AssessmentCompletedPayload;
};

export interface ProgressEvent<K extends ProgressEventType = ProgressEventType> {
  type: K;
  timestamp: number;
  payload: ProgressPayloadMap[K];
}

export interface ProgressStore {
  record<K extends ProgressEventType>(type: K, payload: ProgressPayloadMap[K]): void;
  getEvents(): ProgressEvent[];
  getEventsByType<K extends ProgressEventType>(type: K): ProgressEvent<K>[];
  getCompletedSectionIds(): string[];
}

export class InMemoryProgressStore implements ProgressStore {
  private events: ProgressEvent[] = [];

  record<K extends ProgressEventType>(type: K, payload: ProgressPayloadMap[K]): void {
    this.events.push({
      type,
      timestamp: Date.now(),
      payload,
    } as ProgressEvent);
  }

  getEvents(): ProgressEvent[] {
    return [...this.events];
  }

  getEventsByType<K extends ProgressEventType>(type: K): ProgressEvent<K>[] {
    return this.events.filter((e) => e.type === type) as ProgressEvent<K>[];
  }

  getCompletedSectionIds(): string[] {
    return this.getEventsByType('section_completed').map((e) => e.payload.sectionId);
  }
}

export const defaultProgressStore: ProgressStore = new InMemoryProgressStore();
