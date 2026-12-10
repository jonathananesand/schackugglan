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

/** The five computer opponents (Mus, Kanin, Räv, Björn, Lejon), weakest first. */
export const STICKER_LEVELS = [1, 2, 3, 4, 5] as const;
export type StickerLevel = (typeof STICKER_LEVELS)[number];

export type StageStickerId = `stage-${StickerStageId}`;
/** A win against one level of the computer. */
export type LevelStickerId = `beat-level-${StickerLevel}`;
export type StickerId = StageStickerId | SpecialStickerId | LevelStickerId;

export type Sticker =
  | { id: StageStickerId; kind: 'stage'; stageId: StickerStageId }
  | { id: SpecialStickerId; kind: 'special' }
  | { id: LevelStickerId; kind: 'level'; level: StickerLevel };

/** All stickers, in the order of the book: the stages, then the specials, then the animals. */
export const STICKERS: readonly Sticker[] = [
  ...STICKER_STAGE_IDS.map((stageId): Sticker => ({
    id: `stage-${stageId}`,
    kind: 'stage',
    stageId,
  })),
  ...SPECIAL_STICKER_IDS.map((id): Sticker => ({ id, kind: 'special' })),
  ...STICKER_LEVELS.map((level): Sticker => ({ id: `beat-level-${level}`, kind: 'level', level })),
];

export const STICKER_IDS: readonly StickerId[] = STICKERS.map((sticker) => sticker.id);

const known: ReadonlySet<string> = new Set(STICKER_IDS);

export function isStickerId(value: string): value is StickerId {
  return known.has(value);
}

/**
 * The sticker for finishing a stage, or `undefined` when that stage has none (an id that is not
 * one of `STICKER_STAGE_IDS`, such as a test fixture). The id comes from the list, not from
 * building a string, so the type is the truth.
 */
export function stageStickerId(stageId: string): StageStickerId | undefined {
  const sticker = STICKERS.find((s) => s.kind === 'stage' && s.stageId === stageId);
  return sticker?.kind === 'stage' ? sticker.id : undefined;
}
