import { afterEach, describe, expect, it, vi } from 'vitest';
import { stages } from '../../content/stages';
import { STAGE_IDS } from '../../content/stage-ids';

// The flags are read when the module loads, so each case loads a fresh copy.
async function load({ production, ids }: { production: boolean; ids: readonly string[] }) {
  vi.resetModules();
  vi.stubEnv('DEV', !production);
  vi.stubEnv('VITE_E2E_HOOKS', '');
  vi.doMock('../../content/stage-ids', () => ({ STAGE_IDS: ids }));
  return import('./has-lesson-path');
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('../../content/stage-ids');
  vi.resetModules();
});

describe('hasLessonPath', () => {
  it('is false on the deployed site while no stage is registered, so there is no way in', async () => {
    const { hasLessonPath } = await load({ production: true, ids: [] });
    expect(hasLessonPath()).toBe(false);
  });

  it('is true in the dev server while no stage is registered (the fixture stage fills in)', async () => {
    const { hasLessonPath } = await load({ production: false, ids: [] });
    expect(hasLessonPath()).toBe(true);
  });

  it('is true in the browser-test build while no stage is registered', async () => {
    vi.stubEnv('VITE_E2E_HOOKS', '1');
    vi.resetModules();
    vi.stubEnv('DEV', false);
    vi.doMock('../../content/stage-ids', () => ({ STAGE_IDS: [] }));
    const { hasLessonPath } = await import('./has-lesson-path');
    expect(hasLessonPath()).toBe(true);
  });

  it('is true once a stage is registered, also on the deployed site', async () => {
    const { hasLessonPath } = await load({ production: true, ids: ['stage1'] });
    expect(hasLessonPath()).toBe(true);
  });
});

describe('STAGE_IDS', () => {
  // `has-lesson-path` reads the ids so that the start screen does not have to load the content.
  it('are the ids of the registered stages, in order', () => {
    expect([...STAGE_IDS]).toEqual(stages.map((stage) => stage.id));
  });

  it('are not empty on the real build, so the Lektioner card shows', () => {
    expect(STAGE_IDS.length).toBeGreaterThan(0);
  });
});
