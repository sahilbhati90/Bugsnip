export type Opt = {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
};

export type Rubric = {
  mustInclude: string[];
  reason: string;
  commonWrong: { answer: string; feedback: string }[];
  hints: string[];
  followUp: string;
};

export type MCQQuestion = {
  id: string;
  type: 'mcq';
  conceptTag: string;
  prompt: string;
  options: Opt[];
};

export type OpenQuestion = {
  id: string;
  type: 'open';
  conceptTag: string;
  prompt: string;
  rubric: Rubric;
};

export type Question = MCQQuestion | OpenQuestion;

export type Media = {
  type?: 'image' | 'video';        // default 'image'
  src: string;                     // must start with '/lessons/', e.g. /lessons/java-introduction/atm-inside.webp
  alt: string;                     // required, describes what the media shows
  caption?: string;
  width: number;
  height: number;                  // intrinsic size, used to reserve space and avoid layout shift
  poster?: string;                 // video only
  zoomable?: boolean;              // default true for images
};

export type TutorText = {
  text: string;                    // Markdown subset: paragraphs separated by blank lines, **bold**, *italic*, `code`, simple lists
  media?: Media;                   // shown next to the text
  layout?: 'right' | 'left';       // side of the media in a split turn, default 'right'
  pauseAfterMs?: number;           // extra pause after this turn, 0 to 5000, default 0
};

export type VisualBeat = {
  visual: string;
  loop?: boolean;                  // default true for animated visuals
  restMs?: number;                 // rest between loops, default 1800ms
  [k: string]: unknown;
};

export type Beat =
  | string
  | TutorText
  | { media: Media }
  | VisualBeat
  | { question: Question };

export type Doubt = {
  id?: string;
  question: string;
  answer: string;
};

export type Section = {
  id: string;
  title: string;
  conceptTags: string[];
  beats: Beat[];
  takeaway: string;
  doubts: Doubt[];
};

export type AssessmentBand = {
  min: number;
  label: string;
};

export type AssessmentQuestion = MCQQuestion | { question: MCQQuestion };

export type Assessment = {
  id: string;
  title: string;
  passScore: number;
  rules: string[];
  bands: AssessmentBand[];
  questions: (MCQQuestion | { question: MCQQuestion })[];
};

export type NextChapter = {
  slug: string;
  title: string;
};

export type Chapter = {
  slug: string;
  title: string;
  courseSlug: string;
  sections: Section[];
  assessment?: Assessment;
  nextChapter?: NextChapter;
};

export type SectionStatus = 'not_started' | 'playing' | 'done';
