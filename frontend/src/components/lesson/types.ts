import type {
  Chapter,
  Section,
  Beat,
  TutorText,
  Media,
  Question,
  MCQQuestion,
  OpenQuestion,
  Opt,
  Rubric,
  Doubt,
  Assessment,
  AssessmentBand,
  SectionStatus,
  VisualBeat,
} from '../../types/lesson';

export type {
  Chapter,
  Section,
  Beat,
  TutorText,
  Media,
  Question,
  MCQQuestion,
  OpenQuestion,
  Opt,
  Rubric,
  Doubt,
  Assessment,
  AssessmentBand,
  SectionStatus,
  VisualBeat,
};

// Aliases for backward compatibility
export type Concept = Section;
export type Lesson = Chapter;
export type ConceptStatus = SectionStatus;

export type ChatMessage =
  | {
      id: string;
      type: 'tutor';
      text: string;
      media?: Media;
      layout?: 'right' | 'left';
      pauseAfterMs?: number;
      isTyping?: boolean;
      badge?: string;
      isRunStart?: boolean;
      showTutorLabel?: boolean;
    }
  | {
      id: string;
      type: 'media_beat';
      media: Media;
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
      type: 'question';
      question: Question;
      status: 'active' | 'answered';
      selectedOptionId?: string;
      attempts?: number;
      revealedAnswer?: boolean;
      studentAnswer?: string;
      rubricActive?: boolean;
      revealedHintsCount?: number;
      covered?: boolean;
    }
  | {
      id: string;
      type: 'doubt_gate';
      sectionId: string;
      isCompleted: boolean;
      isLastSection: boolean;
    }
  | {
      id: string;
      type: 'summary';
      summary: {
        points: string[];
        closingNote: string;
      };
    };

export interface FreeDoubtRecord {
  sectionId: string;
  text: string;
  timestamp: number;
}
