import type {
  LessonOutlineResponse,
  LessonProgressResponse,
  LessonSectionDetailResponse,
  AssessmentResponse,
} from '../../lib/lessonApi';

export type PlayerState =
  | 'LOADING'
  | 'PLAYING'
  | 'AWAITING_CHECKPOINT'
  | 'AT_DOUBT_GATE'
  | 'SECTION_COMPLETE'
  | 'ASSESSMENT'
  | 'LESSON_COMPLETE'
  | 'ERROR';

export interface PlayerContext {
  courseSlug: string;
  lessonSlug: string;
  outline: LessonOutlineResponse | null;
  progress: LessonProgressResponse | null;
  currentSection: LessonSectionDetailResponse | null;
  assessment: AssessmentResponse | null;
  activeSectionOrder: number;
  activeNodeId: string | null;
  errorMessage: string | null;
  isAssessmentActive: boolean;
}

export type PlayerEvent =
  | {
      type: 'INIT_SUCCESS';
      payload: {
        outline: LessonOutlineResponse;
        progress: LessonProgressResponse;
        section: LessonSectionDetailResponse;
        assessment: AssessmentResponse | null;
        isAssessmentActive?: boolean;
      };
    }
  | { type: 'INIT_ERROR'; error: string }
  | { type: 'START_PLAYING' }
  | { type: 'NODE_ADVANCE'; nodeId: string }
  | { type: 'CHECKPOINT_REQUIRED'; checkpointId: string }
  | { type: 'CHECKPOINT_RESOLVED'; checkpointId: string }
  | { type: 'DOUBT_GATE_REACHED' }
  | {
      type: 'SECTION_COMPLETED';
      payload: {
        completedSections: number[];
        isLastSection: boolean;
        lessonCompleted: boolean;
      };
    }
  | {
      type: 'SWITCH_SECTION';
      payload: {
        sectionOrder: number;
        sectionDetail: LessonSectionDetailResponse;
      };
    }
  | { type: 'OPEN_ASSESSMENT' }
  | { type: 'ASSESSMENT_COMPLETED'; payload: { passed: boolean; score: number } }
  | { type: 'RETRY_INIT' };

export const initialPlayerContext: PlayerContext = {
  courseSlug: '',
  lessonSlug: '',
  outline: null,
  progress: null,
  currentSection: null,
  assessment: null,
  activeSectionOrder: 1,
  activeNodeId: null,
  errorMessage: null,
  isAssessmentActive: false,
};

export function playerReducer(
  state: { status: PlayerState; context: PlayerContext },
  event: PlayerEvent
): { status: PlayerState; context: PlayerContext } {
  const { status, context } = state;

  switch (event.type) {
    case 'INIT_SUCCESS': {
      const isAssessment = !!event.payload.isAssessmentActive;
      const initialStatus: PlayerState = isAssessment
        ? 'ASSESSMENT'
        : 'PLAYING';

      return {
        status: initialStatus,
        context: {
          ...context,
          outline: event.payload.outline,
          progress: event.payload.progress,
          currentSection: event.payload.section,
          assessment: event.payload.assessment,
          activeSectionOrder: event.payload.section.sectionOrder,
          activeNodeId: event.payload.progress.currentNodeId,
          errorMessage: null,
          isAssessmentActive: isAssessment,
        },
      };
    }

    case 'INIT_ERROR': {
      return {
        status: 'ERROR',
        context: {
          ...context,
          errorMessage: event.error,
        },
      };
    }

    case 'START_PLAYING': {
      if (status === 'LOADING' || status === 'ERROR') {
        return {
          status: 'PLAYING',
          context: { ...context, isAssessmentActive: false },
        };
      }
      return state;
    }

    case 'NODE_ADVANCE': {
      return {
        status: status === 'PLAYING' ? 'PLAYING' : status,
        context: {
          ...context,
          activeNodeId: event.nodeId,
        },
      };
    }

    case 'CHECKPOINT_REQUIRED': {
      return {
        status: 'AWAITING_CHECKPOINT',
        context,
      };
    }

    case 'CHECKPOINT_RESOLVED': {
      return {
        status: 'PLAYING',
        context,
      };
    }

    case 'DOUBT_GATE_REACHED': {
      return {
        status: 'AT_DOUBT_GATE',
        context,
      };
    }

    case 'SECTION_COMPLETED': {
      const updatedProgress = context.progress
        ? {
            ...context.progress,
            completedSections: event.payload.completedSections,
            status: (event.payload.lessonCompleted ? 'COMPLETED' : 'IN_PROGRESS') as any,
          }
        : null;

      if (event.payload.isLastSection) {
        if (context.assessment) {
          return {
            status: 'ASSESSMENT',
            context: {
              ...context,
              progress: updatedProgress,
              isAssessmentActive: true,
            },
          };
        }
        return {
          status: 'LESSON_COMPLETE',
          context: {
            ...context,
            progress: updatedProgress,
          },
        };
      }

      return {
        status: 'SECTION_COMPLETE',
        context: {
          ...context,
          progress: updatedProgress,
        },
      };
    }

    case 'SWITCH_SECTION': {
      return {
        status: 'PLAYING',
        context: {
          ...context,
          activeSectionOrder: event.payload.sectionOrder,
          currentSection: event.payload.sectionDetail,
          isAssessmentActive: false,
        },
      };
    }

    case 'OPEN_ASSESSMENT': {
      return {
        status: 'ASSESSMENT',
        context: {
          ...context,
          isAssessmentActive: true,
        },
      };
    }

    case 'ASSESSMENT_COMPLETED': {
      return {
        status: 'LESSON_COMPLETE',
        context,
      };
    }

    case 'RETRY_INIT': {
      return {
        status: 'LOADING',
        context: {
          ...context,
          errorMessage: null,
        },
      };
    }

    default:
      return state;
  }
}
