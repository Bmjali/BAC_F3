import { M00_LESSONS } from './m00.js';
import { M01_TO_M09_LESSONS } from './m01-m09.js';

export const ALL_LESSONS = [
  ...M00_LESSONS,
  ...M01_TO_M09_LESSONS
];

export const LESSONS_BY_ID = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson])
);