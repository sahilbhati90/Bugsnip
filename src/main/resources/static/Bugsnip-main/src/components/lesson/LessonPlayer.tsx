import React, { useState, useEffect, useRef, useCallback } from 'react';
import type {
  Chapter,
  Section,
  SectionStatus,
  ChatMessage,
  Doubt,
  MCQQuestion,
  OpenQuestion,
  Media,
} from './types';
import { LessonHeader } from './LessonHeader';
import { ConceptsSidebar } from './ConceptsSidebar';
import { ChatFeed } from './ChatFeed';
import { ChatInputBar } from './ChatInputBar';
import { AssessmentView } from './AssessmentView';
import {
  type TutorBackend,
  defaultTutorBackend,
} from './seams/tutor';
import {
  type ProgressStore,
  defaultProgressStore,
} from './seams/progress';

interface LessonPlayerProps {
  chapter?: Chapter;
  // Backwards compatibility prop name
  lesson?: Chapter;
  tutorBackend?: TutorBackend;
  progressStore?: ProgressStore;
}

interface SectionSessionState {
  status: SectionStatus;
  messages: ChatMessage[];
  currentBeatIndex: number;
  doubtGateOpen: boolean;
  availableDoubtQuestions: string[];
  activeQuestion: OpenQuestion | null;
  takeawayShown: boolean;
  isHolding?: boolean;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  chapter,
  lesson,
  tutorBackend = defaultTutorBackend,
  progressStore = defaultProgressStore,
}) => {
  const currentChapter = chapter || lesson;
  if (!currentChapter) {
    throw new Error('LessonPlayer requires a chapter or lesson prop.');
  }

  const { sections, assessment } = currentChapter;

  // Initialize section states dictionary
  const [sectionStates, setSectionStates] = useState<Record<string, SectionSessionState>>(() => {
    const initial: Record<string, SectionSessionState> = {};
    sections.forEach((sec) => {
      initial[sec.id] = {
        status: 'not_started',
        messages: [],
        currentBeatIndex: 0,
        doubtGateOpen: false,
        availableDoubtQuestions: sec.doubts.map((d) => d.question),
        activeQuestion: null,
        takeawayShown: false,
        isHolding: false,
      };
    });
    return initial;
  });

  // Navigation states
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(0);
  const [isAssessmentActive, setIsAssessmentActive] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  // Pacing speed: Slow (3), Normal (4.5), Fast (8) with localStorage persistence
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    if (typeof window === 'undefined') return 4.5;
    try {
      const saved = localStorage.getItem('bugsnip_lesson_speed');
      if (saved) {
        const val = Number(saved);
        if (val === 3 || val === 4.5 || val === 8) return val;
      }
    } catch {
      // localStorage may fail in sandboxed or private contexts
    }
    return 4.5;
  });

  const handleSpeedChange = useCallback((spd: number) => {
    setPlaybackSpeed(spd);
    try {
      localStorage.setItem('bugsnip_lesson_speed', String(spd));
    } catch {}
  }, []);

  // Global "Pause all animations" toggle with session persistence
  const [pauseAllAnimations, setPauseAllAnimations] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = sessionStorage.getItem('bugsnip_pause_animations');
      if (saved) return saved === 'true';
    } catch {}
    return false;
  });

  const handleTogglePauseAllAnimations = useCallback(() => {
    setPauseAllAnimations((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem('bugsnip_pause_animations', String(next));
      } catch {}
      return next;
    });
  }, []);

  // Abort controller ref for managing playback cancellations
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef<boolean>(false);

  const activeSection = sections[activeSectionIndex] || sections[0];
  const activeState = sectionStates[activeSection?.id] || {
    status: 'not_started',
    messages: [],
    currentBeatIndex: 0,
    doubtGateOpen: false,
    availableDoubtQuestions: activeSection?.doubts.map((d) => d.question) || [],
    activeQuestion: null,
    takeawayShown: false,
    isHolding: false,
  };

  // Helper to compute run start and tutor label
  const computeRunProps = useCallback((existingMessages: ChatMessage[]) => {
    const lastMsg = existingMessages[existingMessages.length - 1];
    const isRunStart = !lastMsg || lastMsg.type !== 'tutor';
    const hasPriorTutorRun = existingMessages.some(
      (m) => m.type === 'tutor' && m.isRunStart
    );
    const showTutorLabel = isRunStart && !hasPriorTutorRun;
    return { isRunStart, showTutorLabel };
  }, []);

  // Sync section or assessment from/to URL
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isMountedRef.current) {
      isMountedRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const sectionParam = params.get('section');

      if (sectionParam === 'assessment' && assessment) {
        setIsAssessmentActive(true);
        return;
      }

      if (sectionParam) {
        const secIdx = sections.findIndex((s) => s.id === sectionParam);
        if (secIdx !== -1) {
          setActiveSectionIndex(secIdx);
          setIsAssessmentActive(false);
          return;
        }
      }

      // Default to section 1
      const url = new URL(window.location.href);
      url.searchParams.set('section', sections[0].id);
      window.history.replaceState({}, '', url.toString());
      return;
    }

    // Reflect current view in URL
    const url = new URL(window.location.href);
    if (isAssessmentActive) {
      url.searchParams.set('section', 'assessment');
    } else {
      url.searchParams.set('section', activeSection.id);
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeSectionIndex, activeSection?.id, assessment, isAssessmentActive, sections]);

  // Safe Section Switcher
  const changeActiveSection = useCallback(
    (newIndex: number) => {
      if (newIndex < 0 || newIndex >= sections.length) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      // Finalize any typing message in current section instantly before switching
      setSectionStates((prev) => {
        const curId = sections[activeSectionIndex]?.id;
        if (!curId) return prev;
        const cur = prev[curId];
        if (!cur) return prev;

        const hasTyping = cur.messages.some((m) => m.type === 'tutor' && m.isTyping);
        if (!hasTyping) return prev;

        const updated = cur.messages.map((m) =>
          m.type === 'tutor' && m.isTyping ? { ...m, isTyping: false } : m
        );

        return {
          ...prev,
          [curId]: {
            ...cur,
            messages: updated,
          },
        };
      });

      setIsAssessmentActive(false);
      setActiveSectionIndex(newIndex);
    },
    [activeSectionIndex, sections]
  );

  const openAssessment = useCallback(() => {
    if (!assessment) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsAssessmentActive(true);
  }, [assessment]);

  // Section Playback Engine
  useEffect(() => {
    if (isAssessmentActive) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const signal = controller.signal;

    const secId = activeSection.id;
    const currentState = sectionStates[secId];
    if (!currentState) return;

    // 1. If section has not started, start it
    if (currentState.status === 'not_started') {
      progressStore.record('section_started', { sectionId: secId });

      setSectionStates((prev) => ({
        ...prev,
        [secId]: {
          ...prev[secId],
          status: 'playing',
          currentBeatIndex: 0,
        },
      }));
      return;
    }

    // 2. If playing, check if there is an unfinished typing bubble or active question
    if (currentState.status === 'playing') {
      const isTyping = currentState.messages.some((m) => m.type === 'tutor' && m.isTyping);
      const isQuestionActive = currentState.activeQuestion !== null;
      const isMcqActive = currentState.messages.some(
        (m) => m.type === 'question' && m.status === 'active'
      );
      const isHolding = !!currentState.isHolding;

      // If nothing is typing, not holding, no question is waiting, and doubt gate is not open:
      if (!isTyping && !isHolding && !isQuestionActive && !isMcqActive && !currentState.doubtGateOpen) {
        const beatIdx = currentState.currentBeatIndex;

        // A. Execute Beats in Order
        if (beatIdx < activeSection.beats.length) {
          const nextBeat = activeSection.beats[beatIdx];

          // String Beat
          if (typeof nextBeat === 'string') {
            const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
            const beatMsg: ChatMessage = {
              id: `beat-${secId}-${beatIdx}-${Date.now()}`,
              type: 'tutor',
              text: nextBeat,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            setLiveAnnouncement(nextBeat);

            setSectionStates((prev) => ({
              ...prev,
              [secId]: {
                ...prev[secId],
                messages: [...prev[secId].messages, beatMsg],
                currentBeatIndex: beatIdx + 1,
              },
            }));
          }
          // TutorText Object Beat ({ text, media?, layout?, pauseAfterMs? })
          else if ('text' in nextBeat) {
            const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
            const beatMsg: ChatMessage = {
              id: `beat-${secId}-${beatIdx}-${Date.now()}`,
              type: 'tutor',
              text: nextBeat.text,
              media: nextBeat.media,
              layout: nextBeat.layout,
              pauseAfterMs: nextBeat.pauseAfterMs,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            setLiveAnnouncement(nextBeat.text);

            setSectionStates((prev) => ({
              ...prev,
              [secId]: {
                ...prev[secId],
                messages: [...prev[secId].messages, beatMsg],
                currentBeatIndex: beatIdx + 1,
              },
            }));
          }
          // Standalone Media Beat ({ media: Media })
          else if ('media' in nextBeat && !('text' in nextBeat)) {
            const mediaMsg: ChatMessage = {
              id: `media-${secId}-${beatIdx}-${Date.now()}`,
              type: 'media_beat',
              media: (nextBeat as { media: Media }).media,
            };

            setLiveAnnouncement(`Figure: ${mediaMsg.media.alt}`);

            // Standalone media observation hold (1800ms)
            const isReducedMotion =
              typeof window !== 'undefined' &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const delay = isReducedMotion ? 0 : 1800;

            setSectionStates((prev) => ({
              ...prev,
              [secId]: {
                ...prev[secId],
                messages: [...prev[secId].messages, mediaMsg],
                currentBeatIndex: beatIdx + 1,
                isHolding: delay > 0,
              },
            }));

            if (delay > 0) {
              const timer = setTimeout(() => {
                if (signal.aborted) return;
                setSectionStates((prev) => {
                  const cur = prev[secId];
                  if (!cur) return prev;
                  return {
                    ...prev,
                    [secId]: { ...cur, isHolding: false },
                  };
                });
              }, delay);

              return () => {
                clearTimeout(timer);
                controller.abort();
              };
            }
          }
          // Question Beat
          else if ('question' in nextBeat) {
            const q = nextBeat.question;

            if (q.type === 'mcq') {
              const qMsg: ChatMessage = {
                id: `q-${secId}-${beatIdx}-${Date.now()}`,
                type: 'question',
                question: q,
                status: 'active',
              };

              setLiveAnnouncement(`Question: ${q.prompt}`);

              setSectionStates((prev) => ({
                ...prev,
                [secId]: {
                  ...prev[secId],
                  messages: [...prev[secId].messages, qMsg],
                  currentBeatIndex: beatIdx + 1,
                },
              }));
            } else if (q.type === 'open') {
              // Open question: show prompt as tutor message and activate input bar
              const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
              const promptMsg: ChatMessage = {
                id: `open-prompt-${secId}-${beatIdx}-${Date.now()}`,
                type: 'tutor',
                text: q.prompt,
                isTyping: true,
                isRunStart,
                showTutorLabel,
              };

              setLiveAnnouncement(`Question: ${q.prompt}`);

              setSectionStates((prev) => ({
                ...prev,
                [secId]: {
                  ...prev[secId],
                  messages: [...prev[secId].messages, promptMsg],
                  activeQuestion: q,
                  currentBeatIndex: beatIdx + 1,
                },
              }));
            }
          }
          // Visual Beat
          else if ('visual' in nextBeat) {
            const visualMsg: ChatMessage = {
              id: `visual-${secId}-${beatIdx}-${Date.now()}`,
              type: 'visual',
              data: nextBeat,
            };

            setLiveAnnouncement(`Visual representation: ${nextBeat.visual}`);

            // Observation hold after visual appears (1800ms)
            const isReducedMotion =
              typeof window !== 'undefined' &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const delay = isReducedMotion ? 0 : 1800;

            setSectionStates((prev) => ({
              ...prev,
              [secId]: {
                ...prev[secId],
                messages: [...prev[secId].messages, visualMsg],
                currentBeatIndex: beatIdx + 1,
                isHolding: delay > 0,
              },
            }));

            if (delay > 0) {
              const timer = setTimeout(() => {
                if (signal.aborted) return;
                setSectionStates((prev) => {
                  const cur = prev[secId];
                  if (!cur) return prev;
                  return {
                    ...prev,
                    [secId]: { ...cur, isHolding: false },
                  };
                });
              }, delay);

              return () => {
                clearTimeout(timer);
                controller.abort();
              };
            }
          }
        }
        // B. All Beats Done: Show Key Takeaway as distinct tutor turn
        else if (!currentState.takeawayShown) {
          const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
          const takeawayMsg: ChatMessage = {
            id: `takeaway-${secId}-${Date.now()}`,
            type: 'tutor',
            text: activeSection.takeaway,
            isTyping: true,
            isRunStart,
            showTutorLabel,
          };

          setLiveAnnouncement(`Key takeaway: ${activeSection.takeaway}`);

          setSectionStates((prev) => ({
            ...prev,
            [secId]: {
              ...prev[secId],
              takeawayShown: true,
              messages: [...prev[secId].messages, takeawayMsg],
            },
          }));
        }
        // C. Takeaway Done: Open Doubt Gate
        else {
          const isLast = activeSectionIndex === sections.length - 1;
          const gateMsg: ChatMessage = {
            id: `gate-${secId}-${Date.now()}`,
            type: 'doubt_gate',
            sectionId: secId,
            isCompleted: false,
            isLastSection: isLast,
          };

          setSectionStates((prev) => ({
            ...prev,
            [secId]: {
              ...prev[secId],
              messages: [...prev[secId].messages, gateMsg],
              doubtGateOpen: true,
            },
          }));
        }
      }
    }

    return () => {
      controller.abort();
    };
  }, [activeSection, isAssessmentActive, sectionStates, activeSectionIndex, sections.length, progressStore, computeRunProps]);

  // Handler when a tutor turn completes typing / streaming
  const handleTypingComplete = useCallback(
    (messageId: string) => {
      const secId = activeSection.id;
      const isReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const currentState = sectionStates[secId];
      if (!currentState) return;
      const targetMsg = currentState.messages.find((m) => m.id === messageId);
      if (!targetMsg || !targetMsg.isTyping) return;

      // Pacing delays: 800ms between turns (400ms reduced motion) + extra pauseAfterMs
      const baseDelay = isReducedMotion ? 400 : 800;
      const extraPause = (targetMsg.type === 'tutor' && targetMsg.pauseAfterMs) || 0;
      const totalDelay = baseDelay + extraPause;

      // Step 1: Mark typing as completed immediately so cursor stops, and enter holding state
      setSectionStates((prev) => {
        const cur = prev[secId];
        if (!cur) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.id === messageId ? { ...m, isTyping: false } : m
        );

        return {
          ...prev,
          [secId]: {
            ...cur,
            messages: updatedMessages,
            isHolding: totalDelay > 0,
          },
        };
      });

      // Step 2: After the calm pause, release holding state and show follow-up if needed
      const timer = setTimeout(() => {
        setSectionStates((prev) => {
          const cur = prev[secId];
          if (!cur) return prev;

          if (
            messageId.startsWith('tutor-ans-') ||
            messageId.startsWith('tutor-custom-ans-')
          ) {
            const followUpText = 'Clear now? Ask another one or move on.';
            const { isRunStart, showTutorLabel } = computeRunProps(cur.messages);
            const followUpMsg: ChatMessage = {
              id: `tutor-followup-${secId}-${Date.now()}`,
              type: 'tutor',
              text: followUpText,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            return {
              ...prev,
              [secId]: {
                ...cur,
                messages: [...cur.messages, followUpMsg],
                doubtGateOpen: false,
                isHolding: false,
              },
            };
          }

          if (messageId.startsWith('tutor-followup-')) {
            const isLast = activeSectionIndex === sections.length - 1;
            const gateMsg: ChatMessage = {
              id: `gate-${secId}-${Date.now()}`,
              type: 'doubt_gate',
              sectionId: secId,
              isCompleted: false,
              isLastSection: isLast,
            };

            return {
              ...prev,
              [secId]: {
                ...cur,
                messages: [...cur.messages, gateMsg],
                doubtGateOpen: true,
                isHolding: false,
              },
            };
          }

          return {
            ...prev,
            [secId]: {
              ...cur,
              isHolding: false,
            },
          };
        });
      }, totalDelay);

      return () => clearTimeout(timer);
    },
    [activeSection.id, activeSectionIndex, computeRunProps, sectionStates, sections.length]
  );

  // Skip Current Turn immediately
  const canSkip =
    activeState.messages.some((m) => m.type === 'tutor' && m.isTyping) ||
    !!activeState.isHolding;

  const handleSkipCurrentTurn = useCallback(() => {
    const secId = activeSection.id;
    const typingMsg = activeState.messages.find((m) => m.type === 'tutor' && m.isTyping);

    setSectionStates((prev) => {
      const cur = prev[secId];
      if (!cur) return prev;

      const updated = typingMsg
        ? cur.messages.map((m) =>
            m.id === typingMsg.id ? { ...m, isTyping: false } : m
          )
        : cur.messages;

      return {
        ...prev,
        [secId]: {
          ...cur,
          isHolding: false,
          messages: updated,
        },
      };
    });
  }, [activeSection.id, activeState.messages]);

  // MCQ Answer Handler: Generates student bubble with chosen option text
  const handleAnswerMCQ = useCallback(
    (questionId: string, correct: boolean, attempts: number, optionId: string) => {
      const secId = activeSection.id;
      const q = activeSection.beats
        .map((b) => (typeof b === 'object' && 'question' in b ? b.question : null))
        .find((q) => q?.id === questionId);

      const selectedOption = (q as MCQQuestion)?.options?.find((o) => o.id === optionId);
      const optionText = selectedOption ? selectedOption.text : optionId;

      progressStore.record('question_answered', {
        questionId,
        conceptTag: q?.conceptTag || '',
        correct,
        attempts,
        selfAssessed: false,
      });

      // Generate student response bubble on the right
      const studentMsg: ChatMessage = {
        id: `student-mcq-${Date.now()}`,
        type: 'student',
        text: optionText,
      };

      setSectionStates((prev) => {
        const cur = prev[secId];
        if (!cur) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.type === 'question' && m.question.id === questionId
            ? { ...m, status: 'answered' as const, selectedOptionId: optionId, attempts }
            : m
        );

        return {
          ...prev,
          [secId]: {
            ...cur,
            messages: [...updatedMessages, studentMsg],
          },
        };
      });
    },
    [activeSection, progressStore]
  );

  // Open Question Self-Check Complete Handler: Generates student bubble with action label
  const handleSelfAssessOpen = useCallback(
    (questionId: string, covered: boolean) => {
      const secId = activeSection.id;
      const q = activeState.activeQuestion;
      if (!q) return;

      progressStore.record('question_answered', {
        questionId,
        conceptTag: q.conceptTag,
        attempts: 1,
        selfAssessed: true,
      });

      const studentMsg: ChatMessage = {
        id: `student-rubric-${Date.now()}`,
        type: 'student',
        text: covered ? 'I covered it' : 'Show a hint',
      };

      const followUpMsg: ChatMessage = {
        id: `followup-${secId}-${Date.now()}`,
        type: 'tutor',
        text: q.rubric.followUp,
        isTyping: true,
        isRunStart: true,
      };

      setLiveAnnouncement(`Think about it: ${q.rubric.followUp}`);

      setSectionStates((prev) => {
        const cur = prev[secId];
        if (!cur) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.type === 'question' && m.question.id === questionId
            ? { ...m, status: 'answered' as const, covered }
            : m
        );

        return {
          ...prev,
          [secId]: {
            ...cur,
            activeQuestion: null,
            messages: [...updatedMessages, studentMsg, followUpMsg],
          },
        };
      });
    },
    [activeSection.id, activeState.activeQuestion, progressStore]
  );

  // Select Doubt Chip
  const handleSelectDoubt = useCallback(
    (doubt: Doubt) => {
      const secId = activeSection.id;

      progressStore.record('doubt_asked', {
        sectionId: secId,
        question: doubt.question,
        source: 'chip',
      });

      const studentMsg: ChatMessage = {
        id: `student-q-${Date.now()}`,
        type: 'student',
        text: doubt.question,
      };

      const tutorAnsMsg: ChatMessage = {
        id: `tutor-ans-${Date.now()}`,
        type: 'tutor',
        text: doubt.answer,
        isTyping: true,
        isRunStart: true,
      };

      setLiveAnnouncement(`${doubt.question}. Answer: ${doubt.answer}`);

      setSectionStates((prev) => {
        const cur = prev[secId];
        if (!cur) return prev;

        const remainingDoubts = cur.availableDoubtQuestions.filter((q) => q !== doubt.question);
        const withoutGate = cur.messages.filter((m) => !(m.type === 'doubt_gate' && !m.isCompleted));

        return {
          ...prev,
          [secId]: {
            ...cur,
            doubtGateOpen: false,
            availableDoubtQuestions: remainingDoubts,
            messages: [...withoutGate, studentMsg, tutorAnsMsg],
          },
        };
      });
    },
    [activeSection.id, progressStore]
  );

  // Bottom Input Submission (Handles Open Question Answer OR Free Doubt)
  const handleInputSubmit = useCallback(
    async (text: string) => {
      const secId = activeSection.id;

      // Case 1: Student is answering an active open question
      if (activeState.activeQuestion) {
        const q = activeState.activeQuestion;
        const studentMsg: ChatMessage = {
          id: `student-ans-${Date.now()}`,
          type: 'student',
          text,
        };

        // Evaluate via seam
        await tutorBackend.evaluateOpenAnswer(q, text, 1);

        const rubricMsg: ChatMessage = {
          id: `rubric-${secId}-${Date.now()}`,
          type: 'question',
          question: q,
          status: 'active',
          studentAnswer: text,
        };

        setSectionStates((prev) => {
          const cur = prev[secId];
          if (!cur) return prev;

          return {
            ...prev,
            [secId]: {
              ...cur,
              messages: [...cur.messages, studentMsg, rubricMsg],
            },
          };
        });
        return;
      }

      // Case 2: Student typed a free-form doubt
      if (activeState.doubtGateOpen) {
        progressStore.record('doubt_asked', {
          sectionId: secId,
          question: text,
          source: 'free',
        });

        const studentMsg: ChatMessage = {
          id: `student-custom-${Date.now()}`,
          type: 'student',
          text,
        };

        const tutorResponseText = await tutorBackend.answerDoubt(secId, text);

        const tutorMsg: ChatMessage = {
          id: `tutor-custom-ans-${Date.now()}`,
          type: 'tutor',
          text: tutorResponseText,
          isTyping: true,
          isRunStart: true,
        };

        setLiveAnnouncement(`${text}. ${tutorResponseText}`);

        setSectionStates((prev) => {
          const cur = prev[secId];
          if (!cur) return prev;

          const withoutGate = cur.messages.filter((m) => !(m.type === 'doubt_gate' && !m.isCompleted));

          return {
            ...prev,
            [secId]: {
              ...cur,
              doubtGateOpen: false,
              messages: [...withoutGate, studentMsg, tutorMsg],
            },
          };
        });
      }
    },
    [activeSection.id, activeState.activeQuestion, activeState.doubtGateOpen, progressStore, tutorBackend]
  );

  // Complete Section Handler
  const handleCompleteSection = useCallback(() => {
    const secId = activeSection.id;
    const isLastSection = activeSectionIndex === sections.length - 1;

    progressStore.record('section_completed', { sectionId: secId });

    setSectionStates((prev) => {
      const cur = prev[secId];
      if (!cur) return prev;

      const updated = cur.messages.map((m) =>
        m.type === 'doubt_gate' ? { ...m, isCompleted: true } : m
      );

      return {
        ...prev,
        [secId]: {
          ...cur,
          status: 'done',
          doubtGateOpen: false,
          messages: updated,
        },
      };
    });

    if (isLastSection) {
      if (assessment) {
        openAssessment();
      }
    } else {
      changeActiveSection(activeSectionIndex + 1);
    }
  }, [activeSection.id, activeSectionIndex, assessment, changeActiveSection, openAssessment, progressStore, sections.length]);

  // Replay chapter from beginning
  const handleReplayChapter = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const reset: Record<string, SectionSessionState> = {};
    sections.forEach((sec) => {
      reset[sec.id] = {
        status: 'not_started',
        messages: [],
        currentBeatIndex: 0,
        doubtGateOpen: false,
        availableDoubtQuestions: sec.doubts.map((d) => d.question),
        activeQuestion: null,
        takeawayShown: false,
      };
    });

    setSectionStates(reset);
    setIsAssessmentActive(false);
    setActiveSectionIndex(0);

    const url = new URL(window.location.href);
    url.searchParams.set('section', sections[0].id);
    window.history.replaceState({}, '', url.toString());
  }, [sections]);

  // Section statuses for sidebar
  const sectionStatuses: Record<string, SectionStatus> = {};
  sections.forEach((s) => {
    sectionStatuses[s.id] = sectionStates[s.id]?.status || 'not_started';
  });

  const completedCount = Object.values(sectionStatuses).filter((s) => s === 'done').length;

  return (
    <div className="h-[100dvh] min-h-[100dvh] flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)] overflow-hidden">
      {/* Lesson Header with Pacing Speed, Pause All & Skip Controls */}
      <LessonHeader
        courseTitle={currentChapter.courseSlug.toUpperCase()}
        courseHref={`/dashboard/courses/${currentChapter.courseSlug}`}
        topicTitle={currentChapter.title}
        currentSectionIndex={activeSectionIndex}
        totalSections={sections.length}
        completedSectionsCount={completedCount}
        isAssessmentActive={isAssessmentActive}
        speedWordsPerSec={playbackSpeed}
        pauseAllAnimations={pauseAllAnimations}
        canSkip={canSkip}
        onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
        onChangeSpeed={handleSpeedChange}
        onTogglePauseAllAnimations={handleTogglePauseAllAnimations}
        onSkipCurrentTurn={handleSkipCurrentTurn}
      />

      {/* Main Container: Sidebar + Feed */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Sections Sidebar */}
        <ConceptsSidebar
          sections={sections}
          activeSectionId={activeSection.id}
          sectionStatuses={sectionStatuses}
          hasAssessment={!!assessment}
          isAssessmentActive={isAssessmentActive}
          onSelectSection={(id) => {
            const idx = sections.findIndex((s) => s.id === id);
            if (idx !== -1) changeActiveSection(idx);
          }}
          onSelectAssessment={openAssessment}
          isMobileOpen={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
        />

        {/* Full-width Center Feed & Input Bar Column */}
        <main className="flex-1 h-full min-h-0 flex flex-col items-center overflow-hidden bg-[var(--color-canvas)]">
          {isAssessmentActive && assessment ? (
            <div className="flex-1 w-full overflow-y-auto px-4 py-4">
              <AssessmentView
                assessment={assessment}
                sections={sections}
                courseSlug={currentChapter.courseSlug}
                progressStore={progressStore}
                onSelectSection={(secId) => {
                  const idx = sections.findIndex((s) => s.id === secId);
                  if (idx !== -1) changeActiveSection(idx);
                }}
              />
            </div>
          ) : (
            <>
              <ChatFeed
                messages={activeState.messages}
                allDoubts={activeSection.doubts}
                availableDoubtIds={activeState.availableDoubtQuestions}
                liveAnnouncement={liveAnnouncement}
                speedWordsPerSec={playbackSpeed}
                pauseAllAnimations={pauseAllAnimations}
                isCompletedSection={activeState.status === 'done'}
                onTypingComplete={handleTypingComplete}
                onSelectDoubt={handleSelectDoubt}
                onCompleteSection={handleCompleteSection}
                onAnswerMCQ={handleAnswerMCQ}
                onSelfAssessOpen={handleSelfAssessOpen}
                onReplayLesson={handleReplayChapter}
              />

              {/* Bottom Input Bar */}
              <ChatInputBar
                isGateOpen={activeState.doubtGateOpen}
                isOpenQuestionActive={activeState.activeQuestion !== null}
                onSubmit={handleInputSubmit}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
};
