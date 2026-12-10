import { stage1 } from './stage1';
import { stage2 } from './stage2';
import { stage3 } from './stage3';
import { stage4 } from './stage4';
import { stage5 } from './stage5';
import { stage6 } from './stage6';
import type { Stage } from './types';

/** The lesson path, in order. Filled in by the content tasks (T28 and on). */
export const stages: Stage[] = [stage1, stage2, stage3, stage4, stage5, stage6];
