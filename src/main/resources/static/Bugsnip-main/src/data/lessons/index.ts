import type { Chapter } from '../../types/lesson';
import { chapter as introChapter } from './java-introduction';
import { chapter as variablesChapter } from './java-variables-and-datatypes';
import { validateChapter } from './validator';

export const CHAPTERS_BY_TOPIC: Record<string, Chapter> = {
  introduction: introChapter,
  'variables-and-datatypes': variablesChapter,
};

// Validate all chapters on build / import
Object.values(CHAPTERS_BY_TOPIC).forEach((ch) => {
  validateChapter(ch);
});

export function getChapterBySlug(slug: string): Chapter | undefined {
  const chapter = CHAPTERS_BY_TOPIC[slug];
  if (chapter) {
    validateChapter(chapter);
  }
  return chapter;
}

export { validateChapter };
