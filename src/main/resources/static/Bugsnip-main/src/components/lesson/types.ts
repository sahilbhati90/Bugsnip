export type VisualBeat =
  | { visual: 'assign'; type: string; name: string; value: string }
  | { visual: 'reject'; code: string; value: string; error: string }
  | { visual: 'table'; rows: [string, string, string][] }
  | { visual: 'boxes'; boxes: Array<{ type: string; name: string; value: string }> };

export type Beat = string | VisualBeat;

export interface Doubt {
  id: string;
  question: string;
  answer: string;
}

export interface Concept {
  id: string;
  title: string;
  intro: string;
  beats: Beat[];
  doubts: Doubt[];
}

export interface LessonSummary {
  points: string[];
  closingNote: string;
}

export interface Lesson {
  slug: string;
  title: string;
  courseSlug: string;
  courseTitle: string;
  concepts: Concept[];
  summary: LessonSummary;
}

export type ConceptStatus = 'not_started' | 'playing' | 'done';

export type ChatMessage =
  | {
      id: string;
      type: 'tutor';
      text: string;
      isTyping?: boolean;
    }
  | {
      id: string;
      type: 'student';
      text: string;
    }
  | {
      id: string;
      type: 'visual';
      data: VisualBeat;
    }
  | {
      id: string;
      type: 'doubt_gate';
      conceptId: string;
      isCompleted: boolean;
      isLastConcept: boolean;
    }
  | {
      id: string;
      type: 'summary';
      summary: LessonSummary;
    };

export interface FreeDoubtRecord {
  conceptId: string;
  text: string;
  timestamp: number;
}
