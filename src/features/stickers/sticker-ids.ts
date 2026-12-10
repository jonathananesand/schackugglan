/**
 * Every sticker there is, as one typed list. The artwork (`src/assets/stickers/<id>.svg`, T36), the
 * sticker book (T37) and the earning rules (`earned.ts`) all go by these ids, and the names are
 * `stickers.<id>.name` in the i18n files.
 *
 * There is a stage sticker for all seven stages of the path, also for the ones that have no
 * lessons yet, so that later slices need no new art and no new ids.
 */

export const STICKER_STAGE_IDS = [
  'stage0',
  'stage1',
  'stage2',
  'stage3',
  'stage4',
  'stage5',
  'stage6',
] as const;
export type StickerStageId = (typeof STICKER_STAGE_IDS)[number];

export const SPECIAL_STICKER_IDS = [
  /** The first lesson played. */
  'first-lesson',
  /** The first lesson with three stars. */
  'first-three-stars',
  /** The first game against the computer that was played to the end, whatever the result. */
  'first-game',
  /** Three stars on every lesson of one stage. */
  'all-stars-stage',
] as const;
export type SpecialStickerId = (typeof SPECIAL_STICKER_IDS)[number];

export type StageStickerId = `stage-${StickerStageId}`;
export type StickerId = StageStickerId | SpecialStickerId;

export type Sticker =
  | { id: StageStickerId; kind: 'stage'; stageId: StickerStageId }
  | { id: SpecialStickerId; kind: 'special' };

/** All stickers, in the order of the book: the stages first, then the specials. */
export const STICKERS: readonly Sticker[] = [
  ...STICKER_STAGE_IDS.map((stageId): Sticker => ({
    id: `stage-${stageId}`,
    kind: 'stage',
    stageId,
  })),
  ...SPECIAL_STICKER_IDS.map((id): Sticker => ({ id, kind: 'special' })),
];

export const STICKER_IDS: readonly StickerId[] = STICKERS.map((sticker) => sticker.id);

const known: ReadonlySet<string> = new Set(STICKER_IDS);

export function isStickerId(value: string): value is StickerId {
  return known.has(value);
}

/** The id of the sticker for finishing a stage. Not necessarily one that exists: check `isStickerId`. */
export function stageStickerId(stageId: string): string {
  return `stage-${stageId}`;
}
