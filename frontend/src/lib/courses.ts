export type CourseStatus = 'available' | 'coming_soon';

export interface CourseConfig {
  slug: string;
  title: string;
  shortDescription: string;
  status: CourseStatus;
  badge: 'Available' | 'Coming soon';
  href: string;
  topicCount?: number;
}

export const COURSES: readonly CourseConfig[] = [
  {
    slug: 'dsa',
    title: 'Data Structures & Algorithms',
    shortDescription: 'Practice core algorithmic patterns, data structures, and multi-language test execution.',
    status: 'available',
    badge: 'Available',
    href: '/dashboard/courses/dsa',
  },
  {
    slug: 'java',
    title: 'Java',
    shortDescription: 'Object-oriented programming, modern Java features, collections, and backend concurrency.',
    status: 'available',
    badge: 'Available',
    href: '/dashboard/courses/java',
    topicCount: 3,
  },
] as const;

export function getCourse(slug: string): CourseConfig | undefined {
  return COURSES.find((c) => c.slug === slug);
}
