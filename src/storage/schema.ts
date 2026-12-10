/**
 * What is stored on this device. Changing anything here means a new version and a migration in
 * `migrations.ts` (SPEC: changing the IndexedDB schema is "ask first").
 */
export const DB_NAME = 'schackugglan';
export const CURRENT_VERSION = 3;

export const STORES = {
  profiles: 'profiles',
  settings: 'settings',
  games: 'games',
  progress: 'progress',
  stickers: 'stickers',
} as const;

/** A child who plays. No password: the picker is the whole login. */
export interface Profile {
  id: number;
  name: string;
  /** Which avatar animal the tile shows. The set of animals belongs to the profiles UI. */
  animal: string;
  createdAt: number;
}

/** What a caller gives to make a profile. The store adds `id` and `createdAt`. */
export type NewProfile = Pick<Profile, 'name' | 'animal'>;

/**
 * One lesson that a profile has completed (a lesson with no record is not done). Stored in
 * `progress`, one record per profile and lesson, keyed `[profileId, lessonId]`.
 */
export interface ProgressRecord {
  profileId: number;
  lessonId: string;
  /** The best result so far: 1 to 3 stars, or 0 for a lesson counted as done without stars (skipped by the placement check). */
  stars: number;
  /** When it was first completed. */
  completedAt: number;
}

/**
 * One sticker a profile has earned (a sticker with no record is not earned yet, and one is never
 * taken back). Stored in `stickers`, one record per profile and sticker, keyed
 * `[profileId, stickerId]`. The ids and the rules for earning them belong to `features/stickers`.
 */
export interface StickerRecord {
  profileId: number;
  stickerId: string;
  /** When it was first earned. */
  earnedAt: number;
}
