import type { Stage } from '../types';
import { lesson7, lesson8 } from './pieces';
import { lesson4, lesson5, lesson6 } from './safe';
import { lesson1, lesson2, lesson3 } from './take';

/**
 * Stage 1: safe and unsafe pieces. Take what nobody protects, and look after your own pieces:
 * eight lessons, from "what can my piece take?" to a review with up to ten pieces.
 */
export const stage1: Stage = {
  id: 'stage1',
  titleKey: 'lessons.stage1.title',
  lessons: [lesson1, lesson2, lesson3, lesson4, lesson5, lesson6, lesson7, lesson8],
};
