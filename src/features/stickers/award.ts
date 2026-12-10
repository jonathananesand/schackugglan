import type { Stage } from '../../content/types';
import { pathStages } from '../lessons/path-stages';
import { useProgress } from '../lessons/progress-store';
import { useProfiles } from '../profiles/profiles-store';
import { earned, type EarnedFacts } from './earned';
import type { StickerId } from './sticker-ids';
import { useStickers } from './stickers-store';

/**
 * Gives the playing profile (or this visit, if nobody is) the stickers they have the right to
 * now, and answers the ones that are new, to celebrate. Call it after a lesson was recorded, or
 * with `{ finishedGame: true }` when a game against the computer has ended. Safe to repeat.
 * Never rejects: the stores keep what they cannot save in memory.
 */
export async function awardEarned(
  facts: EarnedFacts = {},
  stages: readonly Stage[] = pathStages(),
): Promise<StickerId[]> {
  await useProfiles.getState().load();
  const profileId = useProfiles.getState().activeId;
  await useProgress.getState().load(profileId);
  // If the player changed in the meantime, the progress on screen is someone else's: it must not count.
  const { profileId: progressFor, done } = useProgress.getState();
  const rights = earned(stages, progressFor === profileId ? done : {}, facts);
  return useStickers.getState().award(profileId, rights);
}
