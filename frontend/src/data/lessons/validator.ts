import type { Chapter, Question, Media } from '../../types/lesson';

export const KNOWN_VISUAL_NAMES = new Set([
  'steps',
  'flow',
  'code',
  'table',
  'jdk-jre-jvm',
  'pipeline',
  'annotated-code',
  'myth-fact',
  'assign',
  'reject',
  'boxes',
]);

function validateMedia(media: Media, chapterSlug: string, sectionId: string): void {
  if (!media || typeof media !== 'object') {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media must be an object.`
    );
  }

  if (typeof media.alt !== 'string' || media.alt.trim().length === 0) {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media alt is required and must be non-empty.`
    );
  }

  if (typeof media.src !== 'string' || !media.src.startsWith('/lessons/')) {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media src must start with "/lessons/", found "${media.src}".`
    );
  }

  if (typeof media.width !== 'number' || media.width <= 0) {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media width must be a positive number, found "${media.width}".`
    );
  }

  if (typeof media.height !== 'number' || media.height <= 0) {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media height must be a positive number, found "${media.height}".`
    );
  }

  if (media.type !== undefined && media.type !== 'image' && media.type !== 'video') {
    throw new Error(
      `In chapter "${chapterSlug}", section "${sectionId}": media type must be "image" or "video", found "${media.type}".`
    );
  }
}

export function validateChapter(chapter: Chapter): void {
  const seenIds = new Set<string>();
  const isDev = typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';

  // 1. Validate sections
  for (const section of chapter.sections) {
    if (seenIds.has(section.id)) {
      throw new Error(
        `Duplicate id found in chapter "${chapter.slug}": section id "${section.id}" is already used.`
      );
    }
    seenIds.add(section.id);

    // Validate beats inside section
    for (const beat of section.beats) {
      if (typeof beat === 'string') {
        if (isDev && beat.length > 700) {
          console.warn(
            `[validator] Dev warning: In chapter "${chapter.slug}", section "${section.id}": text beat is longer than 700 characters (${beat.length} chars).`
          );
        }
      } else if (typeof beat === 'object' && beat !== null) {
        // TutorText beat
        if ('text' in beat && typeof beat.text === 'string') {
          if (isDev && beat.text.length > 700) {
            console.warn(
              `[validator] Dev warning: In chapter "${chapter.slug}", section "${section.id}": text beat is longer than 700 characters (${beat.text.length} chars).`
            );
          }

          if (beat.pauseAfterMs !== undefined) {
            if (
              typeof beat.pauseAfterMs !== 'number' ||
              beat.pauseAfterMs < 0 ||
              beat.pauseAfterMs > 5000
            ) {
              throw new Error(
                `In chapter "${chapter.slug}", section "${section.id}": pauseAfterMs must be between 0 and 5000, found "${beat.pauseAfterMs}".`
              );
            }
          }

          if (beat.media) {
            validateMedia(beat.media, chapter.slug, section.id);
          }
        }
        // Standalone Media Beat
        else if ('media' in beat && !('text' in beat)) {
          validateMedia((beat as { media: Media }).media, chapter.slug, section.id);
        }

        // Visual Beat
        if ('visual' in beat) {
          const visualName = String(beat.visual);
          if (!KNOWN_VISUAL_NAMES.has(visualName)) {
            throw new Error(
              `Unknown visual name "${visualName}" in section "${section.id}" of chapter "${chapter.slug}".`
            );
          }
        }

        // Question Beat
        if ('question' in beat) {
          const q = beat.question as Question;
          validateQuestion(q, seenIds, chapter.slug, section.id);
        }
      }
    }
  }

  // 2. Validate assessment if present
  if (chapter.assessment) {
    const assessment = chapter.assessment;

    if (seenIds.has(assessment.id)) {
      throw new Error(
        `Duplicate id found in chapter "${chapter.slug}": assessment id "${assessment.id}" is already used.`
      );
    }
    seenIds.add(assessment.id);

    const questions = assessment.questions || [];
    const maxScore = questions.length;

    // Validate questions in assessment
    for (const rawQ of questions) {
      const q = (typeof rawQ === 'object' && rawQ !== null && 'question' in rawQ)
        ? (rawQ as { question: Question }).question
        : (rawQ as Question);

      if (q.type !== 'mcq') {
        throw new Error(
          `Assessment question "${q.id}" in chapter "${chapter.slug}" must be of type "mcq", found "${(q as unknown as { type: string }).type}".`
        );
      }
      validateQuestion(q, seenIds, chapter.slug, assessment.id);
    }

    // Validate assessment bands covering 0 to max
    const bands = assessment.bands || [];
    if (bands.length === 0) {
      throw new Error(
        `Assessment in chapter "${chapter.slug}" must have at least one scoring band.`
      );
    }

    const hasZeroBand = bands.some((b) => b.min <= 0);
    const hasMaxBand = bands.some((b) => b.min <= maxScore);

    if (!hasZeroBand || !hasMaxBand) {
      throw new Error(
        `Assessment bands in chapter "${chapter.slug}" must cover scores from 0 to ${maxScore}. Found band mins: [${bands.map((b) => b.min).join(', ')}].`
      );
    }
  }
}

function validateQuestion(
  q: Question,
  seenIds: Set<string>,
  chapterSlug: string,
  contextId: string
): void {
  if (seenIds.has(q.id)) {
    throw new Error(
      `Duplicate id found in chapter "${chapterSlug}": question id "${q.id}" in "${contextId}" is already used.`
    );
  }
  seenIds.add(q.id);

  if (!q.conceptTag || typeof q.conceptTag !== 'string' || q.conceptTag.trim().length === 0) {
    throw new Error(
      `Question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing a conceptTag.`
    );
  }

  if (q.type === 'mcq') {
    if (!Array.isArray(q.options) || q.options.length === 0) {
      throw new Error(
        `MCQ question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" has no options.`
      );
    }
    const correctOptions = q.options.filter((o) => o.correct);
    if (correctOptions.length !== 1) {
      throw new Error(
        `MCQ question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" must have exactly one correct option, found ${correctOptions.length}.`
      );
    }
  } else if (q.type === 'open') {
    const rubric = q.rubric;
    if (!rubric) {
      throw new Error(
        `Open question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing its rubric object.`
      );
    }

    if (!Array.isArray(rubric.mustInclude) || rubric.mustInclude.length === 0) {
      throw new Error(
        `Open question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing required rubric.mustInclude items.`
      );
    }

    if (!rubric.reason || typeof rubric.reason !== 'string' || rubric.reason.trim().length === 0) {
      throw new Error(
        `Open question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing rubric.reason.`
      );
    }

    if (!Array.isArray(rubric.hints)) {
      throw new Error(
        `Open question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing rubric.hints array.`
      );
    }

    if (!rubric.followUp || typeof rubric.followUp !== 'string' || rubric.followUp.trim().length === 0) {
      throw new Error(
        `Open question "${q.id}" in "${contextId}" of chapter "${chapterSlug}" is missing rubric.followUp.`
      );
    }
  }
}
