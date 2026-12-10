/**
 * The ids of the stages in `stages.ts`, in the same order. It is here, and not read from the
 * stages, so that the start screen can tell whether there is a lesson path without loading all the
 * lesson content into the first download. A test (`has-lesson-path.test.ts`) keeps the two equal.
 */
export const STAGE_IDS = ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'] as const;
