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
    const { pathStages } = await load({ production: true });
    expect(pathStages()).toEqual([]);
  });

  it('is the fixture stage in the dev server while no content is registered', async () => {
    const { pathStages } = await load({ production: false });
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
    const { pathStages } = await load({ production: true, real: [realStage] });
    expect(pathStages()).toEqual([realStage]);
    const dev = await load({ production: false, real: [realStage] });
    expect(dev.pathStages()).toEqual([realStage]);
  });
  it('is the same stages at every call, and gives i18n the fixture texts once', async () => {
    const { pathStages } = await load({ production: false });
    const { default: i18n } = await import('../../i18n');
    const add = vi.spyOn(i18n, 'addResourceBundle');
    const first = pathStages();
    expect(pathStages()).toBe(first);
    expect(pathStages()).toBe(first);
    // One bundle per language, not one per call.
    expect(add).toHaveBeenCalledTimes(2);
  });
});
