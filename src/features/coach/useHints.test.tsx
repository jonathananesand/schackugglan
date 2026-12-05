import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EngineError, type Engine } from '../../engine/engine';
import { FakeEngine } from '../../engine/fake-engine';
import { useHints } from './useHints';

// White to mate in one with Qxf7#.
const MATE_IN_ONE = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';

type Props = {
  resetKey: object;
  enabled: boolean;
  getEngine: () => Promise<Engine>;
};

function setup(overrides: Partial<Props> = {}) {
  const engine = new FakeEngine(() => [{ move: 'h5f7', cp: 900 }]);
  const initial: Props = {
    resetKey: {},
    enabled: true,
    getEngine: () => Promise.resolve(engine),
    ...overrides,
  };
  const hook = renderHook(
    (props: Props) => useHints({ fen: MATE_IN_ONE, side: 'white', ...props }),
    { initialProps: initial },
  );
  return { engine, hook, initial };
}

async function ask(hook: ReturnType<typeof setup>['hook']) {
  await act(async () => {
    hook.result.current.ask();
  });
}

describe('useHints', () => {
  it('shows nothing until asked, and does not touch the engine', () => {
    const { hook, engine } = setup();
    expect(hook.result.current.tier).toBe(0);
    expect(hook.result.current.hint).toBeNull();
    expect(engine.asked).toHaveLength(0);
  });

  it('goes tier 1, 2, 3 on repeated asks, and only tier 3 uses the engine', async () => {
    const { hook, engine } = setup();

    await ask(hook);
    expect(hook.result.current.tier).toBe(1);
    expect(hook.result.current.hint).toMatchObject({ tier: 1, squares: [] });

    await ask(hook);
    expect(hook.result.current.tier).toBe(2);
    expect(hook.result.current.hint).toMatchObject({ tier: 2, squares: ['h5'] });
    expect(engine.asked).toHaveLength(0);

    await ask(hook);
    expect(hook.result.current.tier).toBe(3);
    expect(hook.result.current.hint?.move).toEqual({ from: 'h5', to: 'f7' });
    expect(engine.asked).toHaveLength(1);
  });

  it('has nothing more to give after tier 3', async () => {
    const { hook, engine } = setup();
    for (let i = 0; i < 5; i++) await ask(hook);
    expect(hook.result.current.tier).toBe(3);
    expect(engine.asked).toHaveLength(1);
  });

  it('starts again from nothing after a move', async () => {
    const { hook, initial } = setup();
    await ask(hook);
    await ask(hook);
    hook.rerender({ ...initial, resetKey: {} });
    expect(hook.result.current.tier).toBe(0);
    expect(hook.result.current.hint).toBeNull();
    await ask(hook);
    expect(hook.result.current.tier).toBe(1);
  });

  it('starts again from nothing when dismissed', async () => {
    const { hook } = setup();
    await ask(hook);
    await ask(hook);
    act(() => hook.result.current.dismiss());
    expect(hook.result.current.tier).toBe(0);
    expect(hook.result.current.hint).toBeNull();
  });

  it('does nothing while help is not allowed (the computer is thinking, the game is over)', async () => {
    const { hook, initial } = setup({ enabled: false });
    await ask(hook);
    expect(hook.result.current.tier).toBe(0);
    hook.rerender({ ...initial, enabled: true });
    await ask(hook);
    expect(hook.result.current.tier).toBe(1);
  });

  it('keeps the tier and says so when the engine fails on tier 3, and tries again on the next ask', async () => {
    let failing = true;
    const engine = new FakeEngine(() => {
      if (failing) throw new EngineError('timeout');
      return [{ move: 'h5f7', cp: 900 }];
    });
    const { hook } = setup({ getEngine: () => Promise.resolve(engine) });
    await ask(hook);
    await ask(hook);
    await ask(hook);
    expect(hook.result.current.tier).toBe(2);
    expect(hook.result.current.hint?.tier).toBe(2);
    expect(hook.result.current.failed).toBe(true);
    expect(hook.result.current.asking).toBe(false);

    failing = false;
    await ask(hook);
    expect(hook.result.current.tier).toBe(3);
    expect(hook.result.current.failed).toBe(false);
  });

  it('also keeps the tier when the engine cannot be started at all', async () => {
    const { hook } = setup({ getEngine: () => Promise.reject(new Error('no worker')) });
    await ask(hook);
    await ask(hook);
    await ask(hook);
    expect(hook.result.current.tier).toBe(2);
    expect(hook.result.current.failed).toBe(true);
  });

  it('is busy while the engine thinks, and ignores asks meanwhile', async () => {
    let release: () => void = () => {};
    const engine = new FakeEngine();
    const slow = Object.create(engine) as Engine;
    slow.candidates = async (...args) => {
      await new Promise<void>((resolve) => (release = resolve));
      return engine.candidates(...args);
    };
    const { hook } = setup({ getEngine: () => Promise.resolve(slow) });
    await ask(hook);
    await ask(hook);
    await ask(hook);
    expect(hook.result.current.asking).toBe(true);
    await ask(hook);
    release();
    await waitFor(() => expect(hook.result.current.asking).toBe(false));
    expect(hook.result.current.tier).toBe(3);
  });

  it('does not bring a hint back that was dismissed while the engine was still working', async () => {
    let release: () => void = () => {};
    const engine = new FakeEngine();
    const slow = Object.create(engine) as Engine;
    slow.candidates = async (...args) => {
      await new Promise<void>((resolve) => (release = resolve));
      return engine.candidates(...args);
    };
    const { hook } = setup({ getEngine: () => Promise.resolve(slow) });
    await ask(hook);
    await ask(hook);
    await ask(hook);
    act(() => hook.result.current.dismiss());
    await act(async () => release());
    expect(hook.result.current.tier).toBe(0);
    expect(hook.result.current.hint).toBeNull();
    expect(hook.result.current.asking).toBe(false);
  });

  it('throws away an answer that arrives after the position has changed', async () => {
    let release: () => void = () => {};
    const engine = new FakeEngine();
    const slow = Object.create(engine) as Engine;
    slow.candidates = async (...args) => {
      await new Promise<void>((resolve) => (release = resolve));
      return engine.candidates(...args);
    };
    const { hook, initial } = setup({ getEngine: () => Promise.resolve(slow) });
    await ask(hook);
    await ask(hook);
    await ask(hook);
    hook.rerender({ ...initial, getEngine: initial.getEngine, resetKey: {} });
    expect(hook.result.current.asking).toBe(false);
    await act(async () => release());
    expect(hook.result.current.tier).toBe(0);
    expect(hook.result.current.hint).toBeNull();
  });
});
