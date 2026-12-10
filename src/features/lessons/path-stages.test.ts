import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Stage } from '../../content/types';

// `FIXTURE_AVAILABLE` is read when the module loads, so each case loads a fresh copy.
async function load({ production, real = [] }: { production: boolean; real?: Stage[] }) {
  vi.resetModules();
  vi.stubEnv('DEV', !production);
  vi.stubEnv('VITE_E2E_HOOKS', '');
  vi.doMock('../../content/stages', () => ({ stages: real }));
  return import('./path-stages');
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('../../content/stages');
  vi.resetModules();
});

const realStage: Stage = {
  id: 'stage0',
  titleKey: 'stage0.title',
  lessons: [{ id: 'stage0-board', titleKey: 'stage0.board', exercises: [] }],
};

describe('the stages of the path', () => {
  it('has none on the deployed site while no content is registered, so there is no way in', async () => {
    const { hasLessonPath, pathStages } = await load({ production: true });
    expect(hasLessonPath()).toBe(false);
    expect(pathStages()).toEqual([]);
  });

  it('is the fixture stage in the dev server while no content is registered', async () => {
    const { hasLessonPath, pathStages } = await load({ production: false });
    expect(hasLessonPath()).toBe(true);
    expect(pathStages().map((stage) => stage.id)).toEqual(['fixture-stage']);
  });

  it('is the fixture stage in the browser-test build too', async () => {
    vi.stubEnv('VITE_E2E_HOOKS', '1');
    vi.resetModules();
    vi.stubEnv('DEV', false);
    vi.doMock('../../content/stages', () => ({ stages: [] }));
    const { pathStages } = await import('./path-stages');
    expect(pathStages().map((stage) => stage.id)).toEqual(['fixture-stage']);
  });

  it('is the registered stages, and only them, once there is content', async () => {
    const { hasLessonPath, pathStages } = await load({ production: true, real: [realStage] });
    expect(hasLessonPath()).toBe(true);
    expect(pathStages()).toEqual([realStage]);
    const dev = await load({ production: false, real: [realStage] });
    expect(dev.pathStages()).toEqual([realStage]);
  });
});
