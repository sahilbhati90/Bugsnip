import React, { useState, useEffect, useRef, useCallback, useReducer } from 'react';
import { Loader2, AlertCircle, RotateCcw } from 'lucide-react';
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
import {
  fetchLessonOutline,
  fetchSectionDetail,
  fetchLessonProgress,
  updateLessonProgress,
  saveProgressBeacon,
  completeSection,
  fetchDoubtAnswer,
  revealCheckpoint,
  answerCheckpoint,
  fetchAssessment,
  type LessonOutlineResponse,
  type LessonProgressResponse,
  type LessonSectionDetailResponse,
  type BackendLessonNode,
  type AssessmentResponse,
  type DoubtChip,
} from '../../lib/lessonApi';
import { playerReducer, initialPlayerContext } from './lessonPlayerMachine';

interface LessonPlayerProps {
  courseSlug?: string;
  lessonSlug?: string;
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
  availableDoubtChips: DoubtChip[];
  activeQuestion: OpenQuestion | null;
  takeawayShown: boolean;
  isHolding?: boolean;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  courseSlug = 'java',
  lessonSlug: propLessonSlug,
  chapter,
  lesson,
  tutorBackend = defaultTutorBackend,
  progressStore = defaultProgressStore,
}) => {
  const currentChapter = chapter || lesson;
  const effectiveLessonSlug = propLessonSlug || currentChapter?.id || 'introduction';
  const effectiveCourseSlug = courseSlug || currentChapter?.courseSlug || 'java';

  // State machine reducer
  const [machineState, dispatch] = useReducer(playerReducer, {
    status: 'LOADING',
    context: {
      ...initialPlayerContext,
      courseSlug: effectiveCourseSlug,
      lessonSlug: effectiveLessonSlug,
    },
  });

  // Loaded API Data
  const [outline, setOutline] = useState<LessonOutlineResponse | null>(null);
  const [savedProgress, setSavedProgress] = useState<LessonProgressResponse | null>(null);
  const [assessmentData, setAssessmentData] = useState<AssessmentResponse | null>(null);
  const [activeSectionDetail, setActiveSectionDetail] = useState<LessonSectionDetailResponse | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Active section order (1-indexed)
  const [activeSectionOrder, setActiveSectionOrder] = useState<number>(1);
  const [isAssessmentActive, setIsAssessmentActive] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState<boolean>(false);

  // Section states map keyed by sectionOrder
  const [sectionStates, setSectionStates] = useState<Record<number, SectionSessionState>>({});

  // Pacing speed: Slow (3), Normal (4.5), Fast (8) with localStorage persistence
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    if (typeof window === 'undefined') return 4.5;
    try {
      const saved = localStorage.getItem('bugsnip_lesson_speed');
      if (saved) {
        const val = Number(saved);
        if (val === 3 || val === 4.5 || val === 8) return val;
      }
    } catch {}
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
  const lastSavedNodeRef = useRef<string | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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

  // Debounced progress updater
  const triggerProgressSave = useCallback(
    (sectionOrder: number, nodeId: string) => {
      if (lastSavedNodeRef.current === nodeId) return;
      lastSavedNodeRef.current = nodeId;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await updateLessonProgress(effectiveLessonSlug, sectionOrder, nodeId);
        } catch (err) {
          console.error('Progress save failed:', err);
        }
      }, 500);
    },
    [effectiveLessonSlug]
  );

  // Save on page exit / unload
  useEffect(() => {
    const handleUnload = () => {
      if (lastSavedNodeRef.current) {
        saveProgressBeacon(
          effectiveLessonSlug,
          activeSectionOrder,
          lastSavedNodeRef.current
        );
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [effectiveLessonSlug, activeSectionOrder]);

  // ==========================================
  // INITIALIZATION: Load Outline, Progress, and Initial Section
  // ==========================================
  const loadInitialData = useCallback(async () => {
    setIsInitializing(true);
    setInitError(null);

    try {
      // 1. Fetch outline and user progress in parallel
      const [outlineRes, progressRes] = await Promise.all([
        fetchLessonOutline(effectiveCourseSlug, effectiveLessonSlug),
        fetchLessonProgress(effectiveLessonSlug),
      ]);

      setOutline(outlineRes);
      setSavedProgress(progressRes);

      // 2. Fetch assessment if lesson has one
      let assessRes: AssessmentResponse | null = null;
      if (outlineRes.hasAssessment) {
        try {
          assessRes = await fetchAssessment(effectiveLessonSlug);
          setAssessmentData(assessRes);
        } catch (err) {
          console.warn('Could not load assessment:', err);
        }
      }

      // 3. Determine initial section from URL query param or saved progress
      let targetSectionOrder = 1;
      let startInAssessment = false;

      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const sectionParam = urlParams.get('section');

        if (sectionParam === 'assessment' && outlineRes.hasAssessment) {
          startInAssessment = true;
        } else if (sectionParam) {
          const matchingSec = outlineRes.sections.find(
            (s) => s.slug === sectionParam || String(s.sectionOrder) === sectionParam
          );
          if (matchingSec) {
            targetSectionOrder = matchingSec.sectionOrder;
          }
        } else if (progressRes.currentSectionOrder) {
          targetSectionOrder = progressRes.currentSectionOrder;
        }
      } else if (progressRes.currentSectionOrder) {
        targetSectionOrder = progressRes.currentSectionOrder;
      }

      // 4. Fetch the initial section detail
      const sectionDetailRes = await fetchSectionDetail(
        effectiveLessonSlug,
        targetSectionOrder
      );

      setActiveSectionDetail(sectionDetailRes);
      setActiveSectionOrder(targetSectionOrder);
      setIsAssessmentActive(startInAssessment);

      // 5. Build initial section states for all outline sections
      const initialStates: Record<number, SectionSessionState> = {};
      outlineRes.sections.forEach((sec) => {
        const isDone = progressRes.completedSections.includes(sec.sectionOrder);
        initialStates[sec.sectionOrder] = {
          status: isDone ? 'done' : 'not_started',
          messages: [],
          currentBeatIndex: 0,
          doubtGateOpen: false,
          availableDoubtChips: [],
          activeQuestion: null,
          takeawayShown: false,
          isHolding: false,
        };
      });

      setSectionStates(initialStates);

      dispatch({
        type: 'INIT_SUCCESS',
        payload: {
          outline: outlineRes,
          progress: progressRes,
          section: sectionDetailRes,
          assessment: assessRes,
          isAssessmentActive: startInAssessment,
        },
      });

      // Update URL query param to reflect starting section
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (startInAssessment) {
          url.searchParams.set('section', 'assessment');
        } else {
          url.searchParams.set('section', sectionDetailRes.slug);
        }
        window.history.replaceState({}, '', url.toString());
      }
    } catch (err: any) {
      console.error('Lesson initialization error:', err);
      setInitError(err.message || 'Failed to load lesson content. Please retry.');
      dispatch({ type: 'INIT_ERROR', error: err.message || 'Initialization failed' });
    } finally {
      setIsInitializing(false);
    }
  }, [effectiveCourseSlug, effectiveLessonSlug]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // ==========================================
  // SECTION SWITCHER
  // ==========================================
  const changeActiveSection = useCallback(
    async (newOrder: number) => {
      if (!outline || newOrder < 1 || newOrder > outline.sections.length) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }

      // Finalize typing in previous section
      setSectionStates((prev) => {
        const cur = prev[activeSectionOrder];
        if (!cur) return prev;
        const hasTyping = cur.messages.some((m) => m.type === 'tutor' && m.isTyping);
        if (!hasTyping) return prev;
        const updated = cur.messages.map((m) =>
          m.type === 'tutor' && m.isTyping ? { ...m, isTyping: false } : m
        );
        return { ...prev, [activeSectionOrder]: { ...cur, messages: updated } };
      });

      try {
        const sectionDetail = await fetchSectionDetail(effectiveLessonSlug, newOrder);
        setActiveSectionDetail(sectionDetail);
        setActiveSectionOrder(newOrder);
        setIsAssessmentActive(false);

        dispatch({
          type: 'SWITCH_SECTION',
          payload: { sectionOrder: newOrder, sectionDetail },
        });

        if (typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          url.searchParams.set('section', sectionDetail.slug);
          window.history.replaceState({}, '', url.toString());
        }
      } catch (err) {
        console.error('Failed to switch section:', err);
      }
    },
    [activeSectionOrder, effectiveLessonSlug, outline]
  );

  const openAssessment = useCallback(() => {
    if (!assessmentData) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsAssessmentActive(true);
    dispatch({ type: 'OPEN_ASSESSMENT' });

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('section', 'assessment');
      window.history.replaceState({}, '', url.toString());
    }
  }, [assessmentData]);

  // ==========================================
  // PLAYBACK ENGINE
  // ==========================================
  useEffect(() => {
    if (isAssessmentActive || isInitializing || !activeSectionDetail || !outline) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const signal = controller.signal;

    const secOrder = activeSectionOrder;
    const currentState = sectionStates[secOrder];
    const isCompletedSection = savedProgress?.completedSections.includes(secOrder);

    // Case 1: Completed section being revisited -> instant render of all nodes without typing/pauses
    if (isCompletedSection && currentState && currentState.status !== 'done') {
      const nodes = activeSectionDetail.nodes;
      const populatedMessages: ChatMessage[] = [];
      const doubtNode = nodes.find((n) => n.type === 'doubt_gate');
      const doubtChips = doubtNode && 'chips' in doubtNode ? doubtNode.chips : [];

      nodes.forEach((node) => {
        if (node.type === 'message') {
          const { isRunStart, showTutorLabel } = computeRunProps(populatedMessages);
          const isTakeaway = node.speaker === 'takeaway';
          const text = node.text || node.content || '';
          populatedMessages.push({
            id: `msg-${node.id}`,
            type: 'tutor',
            text,
            media: node.media,
            layout: node.layout,
            pauseAfterMs: node.pauseAfterMs,
            isTyping: false,
            isRunStart: isTakeaway ? true : isRunStart,
            showTutorLabel: isTakeaway ? false : showTutorLabel,
            badge: isTakeaway ? 'TAKEAWAY' : undefined,
          });
        } else if (node.type === 'visual') {
          populatedMessages.push({
            id: `vis-${node.id}`,
            type: 'visual',
            data: {
              visual: node.visualType,
              ...(node.props || node.data || {}),
              title: node.title,
              caption: node.caption,
              alt: node.alt,
            },
          });
        } else if (node.type === 'media') {
          populatedMessages.push({
            id: `media-${node.id}`,
            type: 'media_beat',
            media: {
              type: node.mediaType === 'video' ? 'video' : 'image',
              src: node.url,
              alt: node.alt || '',
              caption: node.caption,
              width: node.width || 800,
              height: node.height || 450,
            },
          });
        } else if (node.type === 'checkpoint') {
          populatedMessages.push({
            id: `cp-${node.id}`,
            type: 'tutor',
            text: node.prompt,
            isTyping: false,
            isRunStart: true,
          });
          populatedMessages.push({
            id: `rubric-${node.id}`,
            type: 'question',
            question: {
              id: node.id,
              type: 'open',
              conceptTag: node.conceptTag || '',
              prompt: node.prompt,
              rubric: {
                mustInclude: [],
                reason: '',
                commonWrong: [],
                hints: [],
                followUp: 'Key takeaway reviewed.',
              },
            },
            status: 'answered',
            covered: true,
          });
        } else if (node.type === 'question_mcq') {
          populatedMessages.push({
            id: `mcq-${node.id}`,
            type: 'question',
            question: {
              id: node.id,
              type: 'mcq',
              conceptTag: '',
              prompt: node.prompt,
              options: node.options.map((o) => ({
                id: o.id,
                text: o.text,
                correct: true,
                explanation: '',
              })),
            },
            status: 'answered',
          });
        } else if (node.type === 'doubt_gate') {
          populatedMessages.push({
            id: `gate-${node.id}`,
            type: 'doubt_gate',
            sectionId: String(secOrder),
            isCompleted: true,
            isLastSection: secOrder === outline.sections.length,
          });
        }
      });

      setSectionStates((prev) => ({
        ...prev,
        [secOrder]: {
          status: 'done',
          messages: populatedMessages,
          currentBeatIndex: nodes.length,
          doubtGateOpen: false,
          availableDoubtChips: doubtChips,
          activeQuestion: null,
          takeawayShown: true,
          isHolding: false,
        },
      }));
      return;
    }

    // Case 2: Section not started -> start playing and perform instant catch-up if resuming
    if (!currentState || currentState.status === 'not_started') {
      const nodes = activeSectionDetail.nodes;
      const doubtNode = nodes.find((n) => n.type === 'doubt_gate');
      const doubtChips = doubtNode && 'chips' in doubtNode ? doubtNode.chips : [];

      let catchUpIndex = 0;
      const catchUpMessages: ChatMessage[] = [];

      // Resume catch-up: if this is currentSectionOrder and saved currentNodeId exists, catch up instantly
      if (
        savedProgress &&
        savedProgress.currentSectionOrder === secOrder &&
        savedProgress.currentNodeId
      ) {
        const foundIdx = nodes.findIndex((n) => n.id === savedProgress.currentNodeId);
        if (foundIdx > 0) {
          catchUpIndex = foundIdx;
          for (let i = 0; i < foundIdx; i++) {
            const node = nodes[i];
            if (node.type === 'message') {
              const { isRunStart, showTutorLabel } = computeRunProps(catchUpMessages);
              const isTakeaway = node.speaker === 'takeaway';
              const text = node.text || node.content || '';
              catchUpMessages.push({
                id: `msg-${node.id}`,
                type: 'tutor',
                text,
                media: node.media,
                layout: node.layout,
                pauseAfterMs: node.pauseAfterMs,
                isTyping: false,
                isRunStart: isTakeaway ? true : isRunStart,
                showTutorLabel: isTakeaway ? false : showTutorLabel,
                badge: isTakeaway ? 'TAKEAWAY' : undefined,
              });
            } else if (node.type === 'visual') {
              catchUpMessages.push({
                id: `vis-${node.id}`,
                type: 'visual',
                data: {
                  visual: node.visualType,
                  ...(node.props || node.data || {}),
                  title: node.title,
                  caption: node.caption,
                  alt: node.alt,
                },
              });
            } else if (node.type === 'media') {
              catchUpMessages.push({
                id: `media-${node.id}`,
                type: 'media_beat',
                media: {
                  type: node.mediaType === 'video' ? 'video' : 'image',
                  src: node.url,
                  alt: node.alt || '',
                  caption: node.caption,
                  width: node.width || 800,
                  height: node.height || 450,
                },
              });
            }
          }
        }
      }

      setSectionStates((prev) => ({
        ...prev,
        [secOrder]: {
          status: 'playing',
          messages: catchUpMessages,
          currentBeatIndex: catchUpIndex,
          doubtGateOpen: false,
          availableDoubtChips: doubtChips,
          activeQuestion: null,
          takeawayShown: false,
          isHolding: false,
        },
      }));
      return;
    }

    // Case 3: In progress playing state
    if (currentState.status === 'playing') {
      const isTyping = currentState.messages.some((m) => m.type === 'tutor' && m.isTyping);
      const isQuestionActive = currentState.activeQuestion !== null;
      const isMcqActive = currentState.messages.some(
        (m) => m.type === 'question' && m.status === 'active'
      );
      const isHolding = !!currentState.isHolding;

      if (!isTyping && !isHolding && !isQuestionActive && !isMcqActive && !currentState.doubtGateOpen) {
        const beatIdx = currentState.currentBeatIndex;
        const nodes = activeSectionDetail.nodes;

        if (beatIdx < nodes.length) {
          const nextNode: BackendLessonNode = nodes[beatIdx];

          // Save progress safely
          triggerProgressSave(secOrder, nextNode.id);

          // 3a. Message Node
          if (nextNode.type === 'message') {
            const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
            const isTakeaway = nextNode.speaker === 'takeaway';
            const textToDisplay = nextNode.text || nextNode.content || '';

            const msg: ChatMessage = {
              id: `msg-${nextNode.id}-${Date.now()}`,
              type: 'tutor',
              text: textToDisplay,
              media: nextNode.media,
              layout: nextNode.layout,
              pauseAfterMs: nextNode.pauseAfterMs,
              isTyping: true,
              isRunStart: isTakeaway ? true : isRunStart,
              showTutorLabel: isTakeaway ? false : showTutorLabel,
              badge: isTakeaway ? 'TAKEAWAY' : undefined,
            };

            setLiveAnnouncement(textToDisplay);

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, msg],
                currentBeatIndex: beatIdx + 1,
                takeawayShown: isTakeaway ? true : prev[secOrder].takeawayShown,
              },
            }));
          }
          // 3b. Visual Node
          else if (nextNode.type === 'visual') {
            const visualMsg: ChatMessage = {
              id: `vis-${nextNode.id}-${Date.now()}`,
              type: 'visual',
              data: {
                visual: nextNode.visualType,
                ...(nextNode.props || nextNode.data || {}),
                title: nextNode.title,
                caption: nextNode.caption,
                alt: nextNode.alt,
              },
            };

            setLiveAnnouncement(`Visual representation: ${nextNode.visualType}`);

            const isReducedMotion =
              typeof window !== 'undefined' &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const delay = isReducedMotion ? 0 : 1800;

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, visualMsg],
                currentBeatIndex: beatIdx + 1,
                isHolding: delay > 0,
              },
            }));

            if (delay > 0) {
              const timer = setTimeout(() => {
                if (signal.aborted) return;
                setSectionStates((prev) => {
                  const cur = prev[secOrder];
                  if (!cur) return prev;
                  return { ...prev, [secOrder]: { ...cur, isHolding: false } };
                });
              }, delay);

              return () => {
                clearTimeout(timer);
                controller.abort();
              };
            }
          }
          // 3c. Standalone Media Node
          else if (nextNode.type === 'media') {
            const mediaMsg: ChatMessage = {
              id: `media-${nextNode.id}-${Date.now()}`,
              type: 'media_beat',
              media: {
                type: nextNode.mediaType === 'video' ? 'video' : 'image',
                src: nextNode.url,
                alt: nextNode.alt || '',
                caption: nextNode.caption,
                width: nextNode.width || 800,
                height: nextNode.height || 450,
              },
            };

            setLiveAnnouncement(`Figure: ${mediaMsg.media.alt}`);

            const isReducedMotion =
              typeof window !== 'undefined' &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const delay = isReducedMotion ? 0 : 1800;

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, mediaMsg],
                currentBeatIndex: beatIdx + 1,
                isHolding: delay > 0,
              },
            }));

            if (delay > 0) {
              const timer = setTimeout(() => {
                if (signal.aborted) return;
                setSectionStates((prev) => {
                  const cur = prev[secOrder];
                  if (!cur) return prev;
                  return { ...prev, [secOrder]: { ...cur, isHolding: false } };
                });
              }, delay);

              return () => {
                clearTimeout(timer);
                controller.abort();
              };
            }
          }
          // 3d. MCQ Node
          else if (nextNode.type === 'question_mcq') {
            const qMsg: ChatMessage = {
              id: `q-${nextNode.id}-${Date.now()}`,
              type: 'question',
              question: {
                id: nextNode.id,
                type: 'mcq',
                conceptTag: '',
                prompt: nextNode.prompt,
                options: nextNode.options.map((o) => ({
                  id: o.id,
                  text: o.text,
                  correct: false,
                  explanation: '',
                })),
              },
              status: 'active',
            };

            setLiveAnnouncement(`Question: ${nextNode.prompt}`);

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, qMsg],
                currentBeatIndex: beatIdx + 1,
              },
            }));
          }
          // 3e. Checkpoint (Open Question) Node
          else if (nextNode.type === 'checkpoint') {
            const { isRunStart, showTutorLabel } = computeRunProps(currentState.messages);
            const promptMsg: ChatMessage = {
              id: `cp-prompt-${nextNode.id}-${Date.now()}`,
              type: 'tutor',
              text: nextNode.prompt,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            setLiveAnnouncement(`Question: ${nextNode.prompt}`);

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, promptMsg],
                activeQuestion: {
                  id: nextNode.id,
                  type: 'open',
                  conceptTag: nextNode.conceptTag || '',
                  prompt: nextNode.prompt,
                  rubric: {
                    mustInclude: [],
                    reason: '',
                    commonWrong: [],
                    hints: [],
                    followUp: 'Think about how this applies in your code.',
                  },
                },
                currentBeatIndex: beatIdx + 1,
              },
            }));

            dispatch({ type: 'CHECKPOINT_REQUIRED', checkpointId: nextNode.id });
          }
          // 3f. Doubt Gate Node
          else if (nextNode.type === 'doubt_gate') {
            const isLast = secOrder === outline.sections.length;
            const gateMsg: ChatMessage = {
              id: `gate-${nextNode.id}-${Date.now()}`,
              type: 'doubt_gate',
              sectionId: String(secOrder),
              isCompleted: false,
              isLastSection: isLast,
            };

            setSectionStates((prev) => ({
              ...prev,
              [secOrder]: {
                ...prev[secOrder],
                messages: [...prev[secOrder].messages, gateMsg],
                doubtGateOpen: true,
                availableDoubtChips: nextNode.chips || [],
              },
            }));

            dispatch({ type: 'DOUBT_GATE_REACHED' });
          }
        }
      }
    }

    return () => {
      controller.abort();
    };
  }, [
    activeSectionDetail,
    activeSectionOrder,
    computeRunProps,
    isAssessmentActive,
    isInitializing,
    outline,
    savedProgress,
    sectionStates,
    triggerProgressSave,
  ]);

  // ==========================================
  // HANDLERS FOR TURNS AND INTERACTIONS
  // ==========================================

  // Typing Completed Handler
  const handleTypingComplete = useCallback(
    (messageId: string) => {
      const secOrder = activeSectionOrder;
      const isReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const currentState = sectionStates[secOrder];
      if (!currentState) return;
      const targetMsg = currentState.messages.find((m) => m.id === messageId);
      if (!targetMsg || !targetMsg.isTyping) return;

      const baseDelay = isReducedMotion ? 400 : 800;
      const extraPause = (targetMsg.type === 'tutor' && targetMsg.pauseAfterMs) || 0;
      const totalDelay = baseDelay + extraPause;

      // 1. Mark typing completed immediately
      setSectionStates((prev) => {
        const cur = prev[secOrder];
        if (!cur) return prev;
        const updated = cur.messages.map((m) =>
          m.id === messageId ? { ...m, isTyping: false } : m
        );
        return {
          ...prev,
          [secOrder]: {
            ...cur,
            messages: updated,
            isHolding: totalDelay > 0,
          },
        };
      });

      // 2. Release hold after pause
      const timer = setTimeout(() => {
        setSectionStates((prev) => {
          const cur = prev[secOrder];
          if (!cur) return prev;

          // If this was a doubt answer, show follow-up turn
          if (messageId.startsWith('tutor-ans-') || messageId.startsWith('tutor-custom-ans-')) {
            const followUpText = 'Clear now? Ask another one or move on.';
            const { isRunStart, showTutorLabel } = computeRunProps(cur.messages);
            const followUpMsg: ChatMessage = {
              id: `tutor-followup-${secOrder}-${Date.now()}`,
              type: 'tutor',
              text: followUpText,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            return {
              ...prev,
              [secOrder]: {
                ...cur,
                messages: [...cur.messages, followUpMsg],
                doubtGateOpen: false,
                isHolding: false,
              },
            };
          }

          // If this was follow-up, re-open gate
          if (messageId.startsWith('tutor-followup-')) {
            const isLast = secOrder === (outline?.sections.length || 1);
            const gateMsg: ChatMessage = {
              id: `gate-${secOrder}-${Date.now()}`,
              type: 'doubt_gate',
              sectionId: String(secOrder),
              isCompleted: false,
              isLastSection: isLast,
            };

            return {
              ...prev,
              [secOrder]: {
                ...cur,
                messages: [...cur.messages, gateMsg],
                doubtGateOpen: true,
                isHolding: false,
              },
            };
          }

          return {
            ...prev,
            [secOrder]: {
              ...cur,
              isHolding: false,
            },
          };
        });
      }, totalDelay);

      return () => clearTimeout(timer);
    },
    [activeSectionOrder, computeRunProps, outline?.sections.length, sectionStates]
  );

  // Skip Current Turn
  const activeState = sectionStates[activeSectionOrder] || {
    status: 'not_started',
    messages: [],
    currentBeatIndex: 0,
    doubtGateOpen: false,
    availableDoubtChips: [],
    activeQuestion: null,
    takeawayShown: false,
    isHolding: false,
  };

  const canSkip =
    activeState.messages.some((m) => m.type === 'tutor' && m.isTyping) ||
    !!activeState.isHolding;

  const handleSkipCurrentTurn = useCallback(() => {
    const secOrder = activeSectionOrder;
    const typingMsg = activeState.messages.find((m) => m.type === 'tutor' && m.isTyping);

    setSectionStates((prev) => {
      const cur = prev[secOrder];
      if (!cur) return prev;

      const updated = typingMsg
        ? cur.messages.map((m) =>
            m.id === typingMsg.id ? { ...m, isTyping: false } : m
          )
        : cur.messages;

      return {
        ...prev,
        [secOrder]: {
          ...cur,
          isHolding: false,
          messages: updated,
        },
      };
    });
  }, [activeSectionOrder, activeState.messages]);

  // MCQ Answer Handler
  const handleAnswerMCQ = useCallback(
    (questionId: string, correct: boolean, attempts: number, optionId: string) => {
      const secOrder = activeSectionOrder;
      const nodes = activeSectionDetail?.nodes || [];
      const qNode = nodes.find((n) => n.id === questionId);
      const selectedOption =
        qNode && 'options' in qNode
          ? qNode.options.find((o) => o.id === optionId)
          : null;
      const optionText = selectedOption ? selectedOption.text : optionId;

      const studentMsg: ChatMessage = {
        id: `student-mcq-${Date.now()}`,
        type: 'student',
        text: optionText,
      };

      setSectionStates((prev) => {
        const cur = prev[secOrder];
        if (!cur) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.type === 'question' && m.question.id === questionId
            ? { ...m, status: 'answered' as const, selectedOptionId: optionId, attempts }
            : m
        );

        return {
          ...prev,
          [secOrder]: {
            ...cur,
            messages: [...updatedMessages, studentMsg],
          },
        };
      });
    },
    [activeSectionDetail, activeSectionOrder]
  );

  // Open Question Self-Check Handler
  const handleSelfAssessOpen = useCallback(
    (questionId: string, covered: boolean) => {
      const secOrder = activeSectionOrder;

      const studentMsg: ChatMessage = {
        id: `student-rubric-${Date.now()}`,
        type: 'student',
        text: covered ? 'I covered it' : 'Show a hint',
      };

      const followUpMsg: ChatMessage = {
        id: `followup-${secOrder}-${Date.now()}`,
        type: 'tutor',
        text: 'Keep that principle in mind as we proceed.',
        isTyping: true,
        isRunStart: true,
      };

      setLiveAnnouncement('Keep that principle in mind as we proceed.');

      setSectionStates((prev) => {
        const cur = prev[secOrder];
        if (!cur) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.type === 'question' && m.question.id === questionId
            ? { ...m, status: 'answered' as const, covered }
            : m
        );

        return {
          ...prev,
          [secOrder]: {
            ...cur,
            activeQuestion: null,
            messages: [...updatedMessages, studentMsg, followUpMsg],
          },
        };
      });

      dispatch({ type: 'CHECKPOINT_RESOLVED', checkpointId: questionId });
    },
    [activeSectionOrder]
  );

  // Doubt Chip Selection
  const handleSelectDoubt = useCallback(
    async (chip: Doubt) => {
      const secOrder = activeSectionOrder;

      const studentMsg: ChatMessage = {
        id: `student-q-${Date.now()}`,
        type: 'student',
        text: chip.question,
      };

      try {
        const doubtRes = await fetchDoubtAnswer(effectiveLessonSlug, chip.id || chip.question);

        const tutorAnsMsg: ChatMessage = {
          id: `tutor-ans-${Date.now()}`,
          type: 'tutor',
          text: doubtRes.answer,
          isTyping: true,
          isRunStart: true,
        };

        setLiveAnnouncement(`${chip.question}. Answer: ${doubtRes.answer}`);

        setSectionStates((prev) => {
          const cur = prev[secOrder];
          if (!cur) return prev;

          const remainingChips = cur.availableDoubtChips.filter(
            (c) => c.label !== chip.question && c.id !== chip.id
          );
          const withoutGate = cur.messages.filter(
            (m) => !(m.type === 'doubt_gate' && !m.isCompleted)
          );

          return {
            ...prev,
            [secOrder]: {
              ...cur,
              doubtGateOpen: false,
              availableDoubtChips: remainingChips,
              messages: [...withoutGate, studentMsg, tutorAnsMsg],
            },
          };
        });
      } catch (err) {
        console.error('Failed to fetch doubt answer:', err);
      }
    },
    [activeSectionOrder, effectiveLessonSlug]
  );

  // Input Submission (Open Question Answer OR Free-form doubt)
  const handleInputSubmit = useCallback(
    async (text: string) => {
      const secOrder = activeSectionOrder;

      // Case 1: Student is answering an open question
      if (activeState.activeQuestion) {
        if (isSubmittingAnswer) return;
        setIsSubmittingAnswer(true);

        const q = activeState.activeQuestion;
        const studentMsg: ChatMessage = {
          id: `student-ans-${Date.now()}`,
          type: 'student',
          text,
        };

        const loadingId = `tutor-loading-${Date.now()}`;
        const loadingMsg: ChatMessage = {
          id: loadingId,
          type: 'tutor',
          text: 'Tutor is looking at your answer...',
          isTyping: false,
          isRunStart: true,
          showTutorLabel: true,
        };

        // Immediately show student message and tutor loading bubble
        setSectionStates((prev) => {
          const cur = prev[secOrder];
          if (!cur) return prev;
          return {
            ...prev,
            [secOrder]: {
              ...cur,
              messages: [...cur.messages, studentMsg, loadingMsg],
            },
          };
        });

        try {
          const answerRes = await answerCheckpoint(effectiveLessonSlug, q.id, text);

          // Handle NUDGE
          if (answerRes.status === 'NUDGE') {
            const nudgeText = answerRes.message || 'Could you explain a bit more?';
            const { isRunStart, showTutorLabel } = computeRunProps(
              (sectionStates[secOrder]?.messages || []).filter((m) => m.id !== loadingId)
            );
            const nudgeMsg: ChatMessage = {
              id: `tutor-nudge-${Date.now()}`,
              type: 'tutor',
              text: nudgeText,
              isTyping: true,
              isRunStart,
              showTutorLabel,
            };

            setLiveAnnouncement(nudgeText);

            setSectionStates((prev) => {
              const cur = prev[secOrder];
              if (!cur) return prev;
              const withoutLoading = cur.messages.filter((m) => m.id !== loadingId);
              return {
                ...prev,
                [secOrder]: {
                  ...cur,
                  messages: [...withoutLoading, nudgeMsg],
                },
              };
            });
            setIsSubmittingAnswer(false);
            return;
          }

          // Handle SELF_CHECK or ASSESSED
          // TODO: Phase 4b - when ASSESSED, render full AI assessment feedback and per-rubric results
          const rawRubric = answerRes.rubric || [];
          const mustIncludeItems = Array.isArray(rawRubric)
            ? rawRubric.map((r: any) => (typeof r === 'string' ? r : r.text || ''))
            : [];
          const whyItMatters = answerRes.whyItMatters || '';

          const rubricMsg: ChatMessage = {
            id: `rubric-${secOrder}-${Date.now()}`,
            type: 'question',
            question: {
              ...q,
              rubric: {
                mustInclude: mustIncludeItems,
                reason: whyItMatters,
                commonWrong: [],
                hints: [],
                followUp: answerRes.followUp || 'Think about how this applies in your code.',
              },
            },
            status: 'active',
            studentAnswer: text,
          };

          setSectionStates((prev) => {
            const cur = prev[secOrder];
            if (!cur) return prev;
            const withoutLoading = cur.messages.filter((m) => m.id !== loadingId);
            return {
              ...prev,
              [secOrder]: {
                ...cur,
                messages: [...withoutLoading, rubricMsg],
              },
            };
          });
          setIsSubmittingAnswer(false);
          return;
        } catch (err) {
          console.error('Failed to submit checkpoint answer:', err);

          const errorMsg: ChatMessage = {
            id: `tutor-err-${Date.now()}`,
            type: 'tutor',
            text: 'I had trouble checking that answer. Please try again.',
            isTyping: true,
            isRunStart: true,
            showTutorLabel: true,
          };

          setSectionStates((prev) => {
            const cur = prev[secOrder];
            if (!cur) return prev;
            const withoutLoading = cur.messages.filter((m) => m.id !== loadingId);
            return {
              ...prev,
              [secOrder]: {
                ...cur,
                messages: [...withoutLoading, errorMsg],
              },
            };
          });
          setIsSubmittingAnswer(false);
          return;
        }
      }

      // Case 2: Free doubt
      if (activeState.doubtGateOpen) {
        const studentMsg: ChatMessage = {
          id: `student-custom-${Date.now()}`,
          type: 'student',
          text,
        };

        const tutorResponseText = await tutorBackend.answerDoubt(String(secOrder), text);

        const tutorMsg: ChatMessage = {
          id: `tutor-custom-ans-${Date.now()}`,
          type: 'tutor',
          text: tutorResponseText,
          isTyping: true,
          isRunStart: true,
        };

        setLiveAnnouncement(`${text}. ${tutorResponseText}`);

        setSectionStates((prev) => {
          const cur = prev[secOrder];
          if (!cur) return prev;

          const withoutGate = cur.messages.filter(
            (m) => !(m.type === 'doubt_gate' && !m.isCompleted)
          );

          return {
            ...prev,
            [secOrder]: {
              ...cur,
              doubtGateOpen: false,
              messages: [...withoutGate, studentMsg, tutorMsg],
            },
          };
        });
      }
    },
    [activeSectionOrder, activeState.activeQuestion, activeState.doubtGateOpen, effectiveLessonSlug, tutorBackend]
  );

  // Complete Section Handler
  const handleCompleteSection = useCallback(async () => {
    const secOrder = activeSectionOrder;
    const isLastSection = secOrder === (outline?.sections.length || 1);

    try {
      const progressRes = await completeSection(effectiveLessonSlug, secOrder);
      setSavedProgress(progressRes);

      setSectionStates((prev) => {
        const cur = prev[secOrder];
        if (!cur) return prev;

        const updated = cur.messages.map((m) =>
          m.type === 'doubt_gate' ? { ...m, isCompleted: true } : m
        );

        return {
          ...prev,
          [secOrder]: {
            ...cur,
            status: 'done',
            doubtGateOpen: false,
            messages: updated,
          },
        };
      });

      dispatch({
        type: 'SECTION_COMPLETED',
        payload: {
          completedSections: progressRes.completedSections,
          isLastSection,
          lessonCompleted: progressRes.status === 'COMPLETED',
        },
      });

      if (isLastSection) {
        if (outline?.hasAssessment && assessmentData) {
          openAssessment();
        }
      } else {
        changeActiveSection(secOrder + 1);
      }
    } catch (err) {
      console.error('Failed to complete section:', err);
    }
  }, [
    activeSectionOrder,
    assessmentData,
    changeActiveSection,
    effectiveLessonSlug,
    openAssessment,
    outline?.hasAssessment,
    outline?.sections.length,
  ]);

  // Replay chapter handler
  const handleReplayChapter = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const reset: Record<number, SectionSessionState> = {};
    outline?.sections.forEach((sec) => {
      reset[sec.sectionOrder] = {
        status: 'not_started',
        messages: [],
        currentBeatIndex: 0,
        doubtGateOpen: false,
        availableDoubtChips: [],
        activeQuestion: null,
        takeawayShown: false,
        isHolding: false,
      };
    });

    setSectionStates(reset);
    setIsAssessmentActive(false);
    changeActiveSection(1);
  }, [changeActiveSection, outline?.sections]);

  // ==========================================
  // RENDER HELPERS
  // ==========================================

  // Loading skeleton screen
  if (isInitializing) {
    return (
      <div className="h-[100dvh] min-h-[100dvh] flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)] items-center justify-center p-6 space-y-4">
        <Loader2 size={32} className="animate-spin text-[var(--color-accent)]" />
        <p className="text-sm font-mono text-[var(--color-text-muted)]">
          Loading lesson content...
        </p>
      </div>
    );
  }

  // Error screen with retry
  if (initError || !outline || !activeSectionDetail) {
    return (
      <div className="h-[100dvh] min-h-[100dvh] flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)] items-center justify-center p-6 space-y-4 text-center">
        <div className="w-12 h-12 rounded-full bg-[var(--color-surface-raised)] border border-[var(--color-error-border)] flex items-center justify-center text-[var(--color-error)] mx-auto">
          <AlertCircle size={24} />
        </div>
        <h2 className="text-lg font-semibold text-[var(--color-text)]">
          Failed to load lesson
        </h2>
        <p className="text-sm text-[var(--color-text-muted)] max-w-md">
          {initError || 'An error occurred while fetching lesson content.'}
        </p>
        <button
          type="button"
          onClick={loadInitialData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[var(--color-on-accent)] font-medium text-xs transition-colors cursor-pointer"
        >
          <RotateCcw size={14} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  // Map outline sections to Sidebar-friendly Section[]
  const sidebarSections: Section[] = outline.sections.map((s) => ({
    id: s.slug,
    title: s.title,
    conceptTags: [],
    beats: [],
    takeaway: '',
    doubts: [],
  }));

  // Sidebar statuses map
  const sectionStatuses: Record<string, SectionStatus> = {};
  outline.sections.forEach((s) => {
    const isDone = savedProgress?.completedSections.includes(s.sectionOrder);
    const sessionStatus = sectionStates[s.sectionOrder]?.status;
    sectionStatuses[s.slug] = isDone ? 'done' : sessionStatus || 'not_started';
  });

  const completedCount = savedProgress?.completedSections.length || 0;

  // Convert doubts for ChatFeed
  const doubtsForChatFeed: Doubt[] = (activeState.availableDoubtChips || []).map((c) => ({
    id: c.id,
    question: c.label,
    answer: '',
  }));

  const activeSectionSlug =
    outline.sections.find((s) => s.sectionOrder === activeSectionOrder)?.slug ||
    activeSectionDetail.slug;

  return (
    <div className="h-[100dvh] min-h-[100dvh] flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)] overflow-hidden">
      {/* Lesson Header with Pacing Speed, Pause All & Skip Controls */}
      <LessonHeader
        courseTitle={effectiveCourseSlug.toUpperCase()}
        courseHref={`/dashboard/courses/${effectiveCourseSlug}`}
        topicTitle={outline.title}
        currentSectionIndex={activeSectionOrder - 1}
        totalSections={outline.sections.length}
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
          sections={sidebarSections}
          activeSectionId={activeSectionSlug}
          sectionStatuses={sectionStatuses}
          hasAssessment={outline.hasAssessment}
          isAssessmentActive={isAssessmentActive}
          onSelectSection={(slug) => {
            const sec = outline.sections.find((s) => s.slug === slug);
            if (sec) changeActiveSection(sec.sectionOrder);
          }}
          onSelectAssessment={openAssessment}
          isMobileOpen={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
        />

        {/* Full-width Center Feed & Input Bar Column */}
        <main className="flex-1 h-full min-h-0 flex flex-col items-center overflow-hidden bg-[var(--color-canvas)]">
          {isAssessmentActive && assessmentData ? (
            <div className="flex-1 w-full overflow-y-auto px-4 py-4">
              <AssessmentView
                assessment={{
                  id: assessmentData.id,
                  title: assessmentData.title,
                  passScore: assessmentData.passScore,
                  rules: assessmentData.rules,
                  bands: assessmentData.bands,
                  questions: assessmentData.questions as any,
                }}
                sections={sidebarSections}
                courseSlug={effectiveCourseSlug}
                lessonSlug={effectiveLessonSlug}
                progressStore={progressStore}
                onSelectSection={(slug) => {
                  const sec = outline.sections.find((s) => s.slug === slug);
                  if (sec) changeActiveSection(sec.sectionOrder);
                }}
                onAssessmentCompleted={(_score, _passed) => {
                  fetchLessonProgress(effectiveLessonSlug).then((p) => setSavedProgress(p)).catch(() => {});
                }}
              />
            </div>
          ) : (
            <>
              <ChatFeed
                messages={activeState.messages}
                lessonSlug={effectiveLessonSlug}
                allDoubts={doubtsForChatFeed}
                availableDoubtIds={activeState.availableDoubtChips.map((c) => c.label)}
                liveAnnouncement={liveAnnouncement}
                speedWordsPerSec={playbackSpeed}
                pauseAllAnimations={pauseAllAnimations}
                isCompletedSection={savedProgress?.completedSections.includes(activeSectionOrder)}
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
                isSubmitting={isSubmittingAnswer}
                onSubmit={handleInputSubmit}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
};
