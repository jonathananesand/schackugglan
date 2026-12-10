import { describe, expect, it } from 'vitest';
import { stages as pathStages } from '../../content/stages';
import type { Lesson, Stage } from '../../content/types';
import { earned } from './earned';
import { isStickerId, STICKER_IDS, STICKERS, stageStickerId } from './sticker-ids';

const lesson = (id: string): Lesson => ({ id, titleKey: `t.${id}`, exercises: [] });
const stage = (id: string, ...lessons: string[]): Stage => ({
  id,
  titleKey: `t.${id}`,
  lessons: lessons.map(lesson),
});

describe('the list of stickers', () => {
  it('has a sticker for each of the seven stages, the four specials and the five animals', () => {
    expect([...STICKER_IDS]).toEqual([
      'stage-stage0',
      'stage-stage1',
      'stage-stage2',
      'stage-stage3',
      'stage-stage4',
      'stage-stage5',
      'stage-stage6',
      'first-lesson',
      'first-three-stars',
      'first-game',
      'all-stars-stage',
      'beat-level-1',
      'beat-level-2',
      'beat-level-3',
      'beat-level-4',
      'beat-level-5',
    ]);
    expect(STICKERS).toHaveLength(16);
  });

  it('says which are for a stage, which are special and which are for beating a level', () => {
    expect(STICKERS.filter((s) => s.kind === 'stage')).toHaveLength(7);
    expect(STICKERS.filter((s) => s.kind === 'special')).toHaveLength(4);
    expect(STICKERS.filter((s) => s.kind === 'level')).toHaveLength(5);
    expect(STICKERS.find((s) => s.id === 'beat-level-4')).toEqual({
      id: 'beat-level-4',
      kind: 'level',
      level: 4,
    });
    expect(STICKERS.find((s) => s.id === 'stage-stage3')).toEqual({
      id: 'stage-stage3',
      kind: 'stage',
      stageId: 'stage3',
    });
  });

  it('has a sticker for every stage of the path', () => {
    for (const stage of pathStages) {
      expect(isStickerId(`stage-${stage.id}`), stage.id).toBe(true);
      expect(stageStickerId(stage.id), stage.id).toBe(`stage-${stage.id}`);
    }
  });

  it('names the stage sticker of a stage, and knows its own ids', () => {
    expect(stageStickerId('stage3')).toBe('stage-stage3');
    expect(stageStickerId('fixture')).toBeUndefined();
    expect(isStickerId('first-game')).toBe(true);
    expect(isStickerId('stage-stage7')).toBe(false);
    expect(isStickerId('toString')).toBe(false);
  });
});

describe('earned', () => {
  const stages = [stage('stage1', 'a', 'b'), stage('stage2', 'c')];

  it('is nothing when nothing is done', () => {
    expect(earned(stages, {})).toEqual([]);
  });

  it('gives "first-lesson" for the first lesson done', () => {
    expect(earned(stages, { a: { stars: 1 } })).toEqual(['first-lesson']);
  });

  it('gives "first-three-stars" for a lesson with three stars', () => {
    expect(earned(stages, { a: { stars: 3 } })).toEqual(['first-lesson', 'first-three-stars']);
  });

  it('gives the stage sticker when every lesson of the stage is done, with any stars', () => {
    expect(earned(stages, { a: { stars: 1 }, b: { stars: 2 } })).toEqual([
      'stage-stage1',
      'first-lesson',
    ]);
  });

  it('gives no stage sticker while a lesson of the stage is missing', () => {
    expect(earned(stages, { b: { stars: 3 } })).not.toContain('stage-stage1');
  });

  it('gives "all-stars-stage" when every lesson of one stage has three stars', () => {
    expect(earned(stages, { c: { stars: 3 } })).toEqual([
      'stage-stage2',
      'first-lesson',
      'first-three-stars',
      'all-stars-stage',
    ]);
    expect(earned(stages, { a: { stars: 3 }, b: { stars: 2 } })).not.toContain('all-stars-stage');
  });

  it('gives "first-game" only when a game was finished, whatever the result', () => {
    expect(earned(stages, {})).not.toContain('first-game');
    expect(earned(stages, {}, { finishedGame: false })).not.toContain('first-game');
    expect(earned(stages, {}, { finishedGame: true })).toEqual(['first-game']);
  });

  it('gives the sticker of each level that was beaten, and only those', () => {
    expect(earned(stages, {}, { levelsBeaten: [] })).toEqual([]);
    expect(earned(stages, {}, { levelsBeaten: [1] })).toEqual(['beat-level-1']);
    expect(earned(stages, {}, { levelsBeaten: [5, 3] })).toEqual(['beat-level-3', 'beat-level-5']);
    // Beating a higher level gives nothing for the lower ones.
    expect(earned(stages, {}, { levelsBeaten: [5] })).not.toContain('beat-level-1');
    // A level that does not exist gives nothing.
    expect(earned(stages, {}, { levelsBeaten: [0, 6] })).toEqual([]);
  });

  it('gives nothing for a stage with no lessons yet, however much else is done', () => {
    const withEmpty = [stage('stage1'), stage('stage3', 'x')];
    expect(earned(withEmpty, { x: { stars: 3 } })).toEqual([
      'stage-stage3',
      'first-lesson',
      'first-three-stars',
      'all-stars-stage',
    ]);
    expect(earned([stage('stage1')], {})).toEqual([]);
  });

  it('ignores a lesson that is no longer on the path', () => {
    expect(earned(stages, { gone: { stars: 3 } })).toEqual([]);
    // Another lesson is done, so the stage is not, even though a record for a removed one exists.
    expect(earned(stages, { a: { stars: 3 }, gone: { stars: 3 } })).not.toContain('stage-stage1');
  });

  it('does not count a lesson that the placement check skipped as one the child played', () => {
    expect(earned(stages, { a: { stars: 0 } })).toEqual([]);
    // Skipped lessons still make a stage done, as they do on the path.
    expect(earned(stages, { c: { stars: 0 } })).toEqual(['stage-stage2']);
  });

  it('has no sticker for a stage it has no art for (such as the fixture stage)', () => {
    expect(earned([stage('fixture-stage', 'f')], { f: { stars: 3 } })).toEqual([
      'first-lesson',
      'first-three-stars',
      'all-stars-stage',
    ]);
  });

  it('does not mistake an inherited name for a done lesson', () => {
    expect(earned([stage('stage1', 'toString')], {})).toEqual([]);
  });
});
