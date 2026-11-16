import React, { useState, useEffect, useRef, useCallback } from 'react';
import type {
  Lesson,
  Concept,
  ConceptStatus,
  ChatMessage,
  Doubt,
  FreeDoubtRecord,
} from './types';
import { LessonHeader } from './LessonHeader';
import { ConceptsSidebar } from './ConceptsSidebar';
import { ChatFeed } from './ChatFeed';
import { ChatInputBar } from './ChatInputBar';

interface LessonPlayerProps {
  lesson: Lesson;
}

interface ConceptSessionState {
  status: ConceptStatus;
  messages: ChatMessage[];
  currentBeatIndex: number;
  doubtGateOpen: boolean;
  availableDoubtIds: string[];
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({ lesson }) => {
  const { concepts } = lesson;

  // Initialize concepts state dictionary
  const [conceptStates, setConceptStates] = useState<Record<string, ConceptSessionState>>(() => {
    const initial: Record<string, ConceptSessionState> = {};
    concepts.forEach((concept) => {
      initial[concept.id] = {
        status: 'not_started',
        messages: [],
        currentBeatIndex: 0,
        doubtGateOpen: false,
        availableDoubtIds: concept.doubts.map((d) => d.id),
      };
    });
    return initial;
  });

  // Active concept index (0-based)
  const [activeConceptIndex, setActiveConceptIndex] = useState<number>(0);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  // Store free-form doubts in-memory for future AI tutor seam
  const freeDoubtsRef = useRef<FreeDoubtRecord[]>([]);

  // Abort controller ref for managing concept playback cancellations
  const abortControllerRef = useRef<AbortController | null>(null);

  // Track whether initial mount and URL sync has happened
  const isMountedRef = useRef<boolean>(false);

  // Free doubt handler seam
  const onFreeDoubt = useCallback((conceptId: string, text: string) => {
    const record: FreeDoubtRecord = {
      conceptId,
      text,
      timestamp: Date.now(),
    };
    freeDoubtsRef.current.push(record);
  }, []);

  // Sync concept index from/to URL on mount and update
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isMountedRef.current) {
      isMountedRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const conceptParam = params.get('concept');
      if (conceptParam) {
        const parsed = parseInt(conceptParam, 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= concepts.length) {
          setActiveConceptIndex(parsed - 1);
          return;
        }
      }
      // If no valid param, default to concept 1 and clean URL
      const url = new URL(window.location.href);
      url.searchParams.set('concept', '1');
      window.history.replaceState({}, '', url.toString());
      return;
    }

    // On index change, reflect in URL
    const url = new URL(window.location.href);
    url.searchParams.set('concept', String(activeConceptIndex + 1));
    window.history.replaceState({}, '', url.toString());
  }, [activeConceptIndex, concepts.length]);

  const activeConcept = concepts[activeConceptIndex] || concepts[0];
  const activeState = conceptStates[activeConcept.id] || {
    status: 'not_started',
    messages: [],
    currentBeatIndex: 0,
    doubtGateOpen: false,
    availableDoubtIds: activeConcept.doubts.map((d) => d.id),
  };

  // Safe concept switcher: finalize any partial message before leaving
  const changeActiveConcept = useCallback((newIndex: number) => {
    if (newIndex === activeConceptIndex || newIndex < 0 || newIndex >= concepts.length) return;

    // 1. Cancel active playback signal
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // 2. Adjustment 2: If student leaves mid-typing, finalize that message in full instantly
    setConceptStates((prev) => {
      const currentId = concepts[activeConceptIndex]?.id;
      if (!currentId) return prev;
      const cur = prev[currentId];
      if (!cur) return prev;

      const hasTypingMessage = cur.messages.some((m) => m.type === 'tutor' && m.isTyping);
      if (!hasTypingMessage) return prev;

      const updatedMessages = cur.messages.map((m) =>
        m.type === 'tutor' && m.isTyping ? { ...m, isTyping: false } : m
      );

      return {
        ...prev,
        [currentId]: {
          ...cur,
          messages: updatedMessages,
        },
      };
    });

    setActiveConceptIndex(newIndex);
  }, [activeConceptIndex, concepts]);

  // Concept playback manager
  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const signal = controller.signal;

    const conceptId = activeConcept.id;
    const currentState = conceptStates[conceptId];

    if (!currentState) return;

    // If concept has not started, start it by playing intro
    if (currentState.status === 'not_started') {
      const introText = activeConcept.intro;
      const introMessage: ChatMessage = {
        id: `intro-${conceptId}-${Date.now()}`,
        type: 'tutor',
        text: introText,
        isTyping: true,
      };

      setLiveAnnouncement(introText);

      setConceptStates((prev) => ({
        ...prev,
        [conceptId]: {
          ...prev[conceptId],
          status: 'playing',
          messages: [introMessage],
          currentBeatIndex: 0,
        },
      }));
      return;
    }

    // If concept is in 'playing' status, check if there is an unfinished typing message
    if (currentState.status === 'playing') {
      const activeTypingMsg = currentState.messages.find(
        (m) => m.type === 'tutor' && m.isTyping
      );

      // If nothing is actively typing and doubt gate is not open yet:
      if (!activeTypingMsg && !currentState.doubtGateOpen) {
        const beatIdx = currentState.currentBeatIndex;
        if (beatIdx < activeConcept.beats.length) {
          const nextBeat = activeConcept.beats[beatIdx];

          if (typeof nextBeat === 'string') {
            const beatMsg: ChatMessage = {
              id: `beat-${conceptId}-${beatIdx}-${Date.now()}`,
              type: 'tutor',
              text: nextBeat,
              isTyping: true,
            };

            setLiveAnnouncement(nextBeat);

            setConceptStates((prev) => ({
              ...prev,
              [conceptId]: {
                ...prev[conceptId],
                messages: [...prev[conceptId].messages, beatMsg],
              },
            }));
          } else {
            // Visual beat (appears as card)
            const visualMsg: ChatMessage = {
              id: `visual-${conceptId}-${beatIdx}-${Date.now()}`,
              type: 'visual',
              data: nextBeat,
            };

            setLiveAnnouncement(`Visual representation: ${nextBeat.visual}`);

            setConceptStates((prev) => ({
              ...prev,
              [conceptId]: {
                ...prev[conceptId],
                messages: [...prev[conceptId].messages, visualMsg],
                currentBeatIndex: beatIdx + 1,
              },
            }));

            // Pause slightly for the student to observe the visual, then trigger next beat
            const timer = setTimeout(() => {
              if (signal.aborted) return;
              // Trigger state refresh for next beat
              setConceptStates((prev) => ({ ...prev }));
            }, 1200);

            return () => {
              clearTimeout(timer);
              controller.abort();
            };
          }
        } else {
          // All beats finished: open doubt gate
          const doubtPrompt = 'Any doubts on this? Tap one below or type your own.';
          const promptMsg: ChatMessage = {
            id: `doubt-prompt-${conceptId}-${Date.now()}`,
            type: 'tutor',
            text: doubtPrompt,
            isTyping: true,
          };

          setLiveAnnouncement(doubtPrompt);

          setConceptStates((prev) => ({
            ...prev,
            [conceptId]: {
              ...prev[conceptId],
              messages: [...prev[conceptId].messages, promptMsg],
            },
          }));
        }
      }
    }

    return () => {
      controller.abort();
    };
  }, [activeConcept, conceptStates]);

  // Handler when a tutor bubble completes its typewriter animation
  const handleTypingComplete = useCallback(
    (messageId: string) => {
      const conceptId = activeConcept.id;

      setConceptStates((prev) => {
        const cur = prev[conceptId];
        if (!cur) return prev;

        // Check if message belongs to current concept
        const targetMsg = cur.messages.find((m) => m.id === messageId);
        if (!targetMsg || !targetMsg.isTyping) return prev;

        const updatedMessages = cur.messages.map((m) =>
          m.id === messageId ? { ...m, isTyping: false } : m
        );

        // Check if this was a standard beat message or intro
        if (messageId.startsWith('intro-')) {
          return {
            ...prev,
            [conceptId]: {
              ...cur,
              messages: updatedMessages,
              currentBeatIndex: 0,
            },
          };
        }

        if (messageId.startsWith('beat-')) {
          return {
            ...prev,
            [conceptId]: {
              ...cur,
              messages: updatedMessages,
              currentBeatIndex: cur.currentBeatIndex + 1,
            },
          };
        }

        if (messageId.startsWith('doubt-prompt-')) {
          // The doubt prompt finished typing -> reveal doubt chips and open gate
          const isLast = activeConceptIndex === concepts.length - 1;
          const gateMsg: ChatMessage = {
            id: `gate-${conceptId}-${Date.now()}`,
            type: 'doubt_gate',
            conceptId,
            isCompleted: false,
            isLastConcept: isLast,
          };

          return {
            ...prev,
            [conceptId]: {
              ...cur,
              messages: [...updatedMessages, gateMsg],
              doubtGateOpen: true,
            },
          };
        }

        if (
          messageId.startsWith('tutor-ans-') ||
          messageId.startsWith('tutor-custom-ans-')
        ) {
          // Tutor finished answering doubt -> append follow-up prompt
          const followUpText = 'Clear now? Ask another one or move on.';
          const followUpMsg: ChatMessage = {
            id: `tutor-followup-${conceptId}-${Date.now()}`,
            type: 'tutor',
            text: followUpText,
            isTyping: true,
          };

          setLiveAnnouncement(followUpText);

          return {
            ...prev,
            [conceptId]: {
              ...cur,
              messages: [...updatedMessages, followUpMsg],
              doubtGateOpen: false,
            },
          };
        }

        if (messageId.startsWith('tutor-followup-')) {
          // Tutor follow-up finished typing -> show doubt chips again and re-open input
          const isLast = activeConceptIndex === concepts.length - 1;
          const gateMsg: ChatMessage = {
            id: `gate-${conceptId}-${Date.now()}`,
            type: 'doubt_gate',
            conceptId,
            isCompleted: false,
            isLastConcept: isLast,
          };

          return {
            ...prev,
            [conceptId]: {
              ...cur,
              messages: [...updatedMessages, gateMsg],
              doubtGateOpen: true,
            },
          };
        }

        return {
          ...prev,
          [conceptId]: {
            ...cur,
            messages: updatedMessages,
          },
        };
      });
    },
    [activeConcept.id, activeConceptIndex, concepts.length]
  );

  // Student selects a doubt chip
  const handleSelectDoubt = useCallback(
    (doubt: Doubt) => {
      const conceptId = activeConcept.id;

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
      };

      setLiveAnnouncement(`${doubt.question}. Answer: ${doubt.answer}`);

      setConceptStates((prev) => {
        const cur = prev[conceptId];
        if (!cur) return prev;

        const updatedAvailable = cur.availableDoubtIds.filter((id) => id !== doubt.id);
        // Remove uncompleted doubt_gate from messages so student Q&A follows naturally
        const messagesWithoutGate = cur.messages.filter(
          (m) => !(m.type === 'doubt_gate' && !m.isCompleted)
        );

        return {
          ...prev,
          [conceptId]: {
            ...cur,
            doubtGateOpen: false,
            availableDoubtIds: updatedAvailable,
            messages: [...messagesWithoutGate, studentMsg, tutorAnsMsg],
          },
        };
      });
    },
    [activeConcept.id]
  );

  // Student types a free-form doubt in the bottom input bar
  const handleSubmitDoubt = useCallback(
    (text: string) => {
      const conceptId = activeConcept.id;

      // 1. Route to AI seam function (in-memory)
      onFreeDoubt(conceptId, text);

      // 2. Add student message
      const studentMsg: ChatMessage = {
        id: `student-custom-${Date.now()}`,
        type: 'student',
        text,
      };

      // 3. Add scripted tutor fallback message
      const fallbackText =
        'Free-form doubts will be answered by the AI tutor in a later version. I have saved your question.';
      const fallbackMsg: ChatMessage = {
        id: `tutor-custom-ans-${Date.now()}`,
        type: 'tutor',
        text: fallbackText,
        isTyping: true,
      };

      setLiveAnnouncement(`${text}. ${fallbackText}`);

      setConceptStates((prev) => {
        const cur = prev[conceptId];
        if (!cur) return prev;

        // Remove uncompleted doubt_gate from messages so student Q&A follows naturally
        const messagesWithoutGate = cur.messages.filter(
          (m) => !(m.type === 'doubt_gate' && !m.isCompleted)
        );

        return {
          ...prev,
          [conceptId]: {
            ...cur,
            doubtGateOpen: false,
            messages: [...messagesWithoutGate, studentMsg, fallbackMsg],
          },
        };
      });
    },
    [activeConcept.id, onFreeDoubt]
  );

  // Student clicks "No doubt, next concept" or "No doubt, finish lesson"
  const handleCompleteConcept = useCallback(() => {
    const conceptId = activeConcept.id;
    const isLastConcept = activeConceptIndex === concepts.length - 1;

    setConceptStates((prev) => {
      const cur = prev[conceptId];
      if (!cur) return prev;

      // Mark doubt gate completed
      const updatedMessages = cur.messages.map((m) =>
        m.type === 'doubt_gate' ? { ...m, isCompleted: true } : m
      );

      // If last concept, append summary card
      if (isLastConcept) {
        const summaryMsg: ChatMessage = {
          id: `summary-${Date.now()}`,
          type: 'summary',
          summary: lesson.summary,
        };
        return {
          ...prev,
          [conceptId]: {
            ...cur,
            status: 'done',
            doubtGateOpen: false,
            messages: [...updatedMessages, summaryMsg],
          },
        };
      }

      return {
        ...prev,
        [conceptId]: {
          ...cur,
          status: 'done',
          doubtGateOpen: false,
          messages: updatedMessages,
        },
      };
    });

    if (!isLastConcept) {
      changeActiveConcept(activeConceptIndex + 1);
    }
  }, [activeConcept.id, activeConceptIndex, changeActiveConcept, concepts.length, lesson.summary]);

  // Replay lesson from the beginning
  const handleReplayLesson = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const resetStates: Record<string, ConceptSessionState> = {};
    concepts.forEach((concept) => {
      resetStates[concept.id] = {
        status: 'not_started',
        messages: [],
        currentBeatIndex: 0,
        doubtGateOpen: false,
        availableDoubtIds: concept.doubts.map((d) => d.id),
      };
    });

    setConceptStates(resetStates);
    setActiveConceptIndex(0);

    const url = new URL(window.location.href);
    url.searchParams.set('concept', '1');
    window.history.replaceState({}, '', url.toString());
  }, [concepts]);

  // Calculate statuses dictionary for the sidebar
  const conceptStatuses: Record<string, ConceptStatus> = {};
  concepts.forEach((c) => {
    conceptStatuses[c.id] = conceptStates[c.id]?.status || 'not_started';
  });

  const completedConceptsCount = Object.values(conceptStatuses).filter(
    (s) => s === 'done'
  ).length;

  return (
    <div className="h-[100dvh] min-h-[100dvh] flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)] overflow-hidden">
      {/* Lesson Header */}
      <LessonHeader
        courseTitle={lesson.courseTitle}
        courseHref={`/dashboard/courses/${lesson.courseSlug}`}
        topicTitle={lesson.title}
        currentConceptIndex={activeConceptIndex}
        totalConcepts={concepts.length}
        completedConceptsCount={completedConceptsCount}
        onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
      />

      {/* Main Container: Sidebar + Chat Feed */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Concepts Sidebar */}
        <ConceptsSidebar
          concepts={concepts}
          activeConceptId={activeConcept.id}
          conceptStatuses={conceptStatuses}
          onSelectConcept={(id) => {
            const idx = concepts.findIndex((c) => c.id === id);
            if (idx !== -1) changeActiveConcept(idx);
          }}
          isMobileOpen={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
        />

        {/* Center Chat Feed & Input Column */}
        <main className="flex-1 h-full min-h-0 flex flex-col items-center overflow-hidden bg-[var(--color-canvas)]">
          <ChatFeed
            messages={activeState.messages}
            allDoubts={activeConcept.doubts}
            availableDoubtIds={activeState.availableDoubtIds}
            liveAnnouncement={liveAnnouncement}
            onTypingComplete={handleTypingComplete}
            onSelectDoubt={handleSelectDoubt}
            onCompleteConcept={handleCompleteConcept}
            onReplayLesson={handleReplayLesson}
          />

          {/* Bottom Fixed Input Bar */}
          <ChatInputBar
            isGateOpen={activeState.doubtGateOpen}
            onSubmit={handleSubmitDoubt}
          />
        </main>
      </div>
    </div>
  );
};
