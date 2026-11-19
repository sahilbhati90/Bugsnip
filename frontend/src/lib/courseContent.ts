export interface CourseTopic {
  slug: string;
  title: string;
  summary: string;
  order: number;
  // Extensibility hooks for future modules and steps without rewriting
  moduleId?: string;
  steps?: readonly unknown[];
}

export interface CourseDetail {
  slug: string;
  title: string;
  description: string;
  topics: readonly CourseTopic[];
}

export const JAVA_COURSE_CONTENT: CourseDetail = {
  slug: 'java',
  title: 'Java',
  description: 'Object-oriented programming, modern Java features, collections framework, and backend concurrency.',
  topics: [
    {
      slug: 'introduction',
      title: 'Introduction',
      summary: 'What Java is, how a Java program runs on the JVM, and writing your first program.',
      order: 1,
    },
    {
      slug: 'variables-and-datatypes',
      title: 'Variables and datatypes',
      summary: 'Declaring variables, primitive types, reference types, and basic arithmetic operations.',
      order: 2,
    },
    {
      slug: 'conditional-statements',
      title: 'Conditional statements',
      summary: 'Control flow with if-else branching, switch expressions, and boolean logic.',
      order: 3,
    },
  ],
};

const COURSES_CONTENT_MAP: Record<string, CourseDetail> = {
  java: JAVA_COURSE_CONTENT,
};

export function getCourseContent(slug: string): CourseDetail | undefined {
  return COURSES_CONTENT_MAP[slug];
}

export function getCourseTopic(courseSlug: string, topicSlug: string): CourseTopic | undefined {
  const course = getCourseContent(courseSlug);
  if (!course) return undefined;
  return course.topics.find((t) => t.slug === topicSlug);
}

export function getAdjacentTopics(
  courseSlug: string,
  topicSlug: string
): { prev?: CourseTopic; next?: CourseTopic } {
  const course = getCourseContent(courseSlug);
  if (!course) return {};

  const sortedTopics = [...course.topics].sort((a, b) => a.order - b.order);
  const currentIndex = sortedTopics.findIndex((t) => t.slug === topicSlug);

  if (currentIndex === -1) return {};

  const prev = currentIndex > 0 ? sortedTopics[currentIndex - 1] : undefined;
  const next = currentIndex < sortedTopics.length - 1 ? sortedTopics[currentIndex + 1] : undefined;

  return { prev, next };
}
