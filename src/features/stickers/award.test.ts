import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Lesson, Stage } from '../../content/types';
import { useProfiles } from '../profiles/profiles-store';
import { useProgress } from '../lessons/progress-store';
import { awardEarned } from './award';
import { useStickers } from './stickers-store';

const lesson = (id: string): Lesson => ({ id, titleKey: `test.${id}`, exercises: [] });
const stages: Stage[] = [
  { id: 'stage1', titleKey: 'test.s1', lessons: [lesson('l1'), lesson('l2')] },
];

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  useProfiles.reset();
  useProgress.reset();
  useStickers.reset();
});

async function playing(name: string) {
  await useProfiles.getState().load();
  const result = await useProfiles.getState().create({ name, animal: 'katt' });
  if (!result.ok) throw new Error('could not make the profile');
  return result.profile.id;
}

describe('awardEarned', () => {
  it('gives the playing profile what their lessons have earned, and says what is new', async () => {
    const id = await playing('Astrid');
    await useProgress.getState().complete(id, 'l1', 3);
    expect(await awardEarned({}, stages)).toEqual(['first-lesson', 'first-three-stars']);
    expect(useStickers.getState().profileId).toBe(id);
    // Only what is new the second time.
    await useProgress.getState().complete(id, 'l2', 2);
    expect(await awardEarned({}, stages)).toEqual(['stage-stage1']);
    expect(await awardEarned({}, stages)).toEqual([]);
  });

  it('gives first-game for a finished game, for the playing profile only', async () => {
    const astrid = await playing('Astrid');
    expect(await awardEarned({ finishedGame: true }, stages)).toEqual(['first-game']);
    expect(useStickers.getState().owned).toEqual(['first-game']);
    const olle = await playing('Olle');
    expect(olle).not.toBe(astrid);
    await useStickers.getState().load(olle);
    expect(useStickers.getState().owned).toEqual([]);
  });

  it('gives the sticker of a level that was beaten, and says it is new only once', async () => {
    await playing('Astrid');
    expect(await awardEarned({ finishedGame: true, levelsBeaten: [3] }, stages)).toEqual([
      'first-game',
      'beat-level-3',
    ]);
    expect(await awardEarned({ finishedGame: true, levelsBeaten: [3] }, stages)).toEqual([]);
    expect(await awardEarned({ finishedGame: true }, stages)).toEqual([]);
    expect(useStickers.getState().owned).toEqual(['first-game', 'beat-level-3']);
  });

  it('keeps them for this visit when nobody is playing', async () => {
    await useProfiles.getState().load();
    expect(await awardEarned({ finishedGame: true }, stages)).toEqual(['first-game']);
    expect(useStickers.getState().profileId).toBeNull();
    expect(useStickers.getState().owned).toEqual(['first-game']);
  });
});
