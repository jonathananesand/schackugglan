import { describe, expect, it, vi } from 'vitest';
import { createEngine, EngineError } from './engine';
import { fakeStockfish } from './fake-stockfish';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('engine wrapper', () => {
  it('starts the worker only when first asked, then answers with a move', async () => {
    const fish = fakeStockfish({ lines: () => [{ move: 'g1f3', cp: 25 }] });
    const engine = createEngine({ createTransport: fish.createTransport });
    expect(fish.workersStarted).toBe(0);

    await expect(engine.bestMove(START, { depth: 4 })).resolves.toBe('g1f3');

    expect(fish.workersStarted).toBe(1);
    // The protocol the real engine needs: position first, then the search limit.
    expect(fish.sent.indexOf(`position fen ${START}`)).toBeLessThan(
      fish.sent.indexOf('go depth 4'),
    );
  });

  it('returns the candidate lines best first, with mate scores ranked beyond any material', async () => {
    const fish = fakeStockfish({
      lines: () => [
        { move: 'd1h5', mate: 3 },
        { move: 'e2e4', cp: 40 },
        { move: 'a2a3', cp: -15 },
      ],
    });
    const engine = createEngine({ createTransport: fish.createTransport });

    const lines = await engine.candidates(START, { depth: 6, multiPv: 3 });

    expect(lines.map((line) => line.move)).toEqual(['d1h5', 'e2e4', 'a2a3']);
    expect(lines[0]).toMatchObject({ mate: 3 });
    expect(lines[0]!.cp).toBeGreaterThan(lines[1]!.cp);
    expect(lines[2]!.cp).toBe(-15);
  });

  it('evaluates a position from the side to move', async () => {
    const fish = fakeStockfish({ lines: () => [{ move: 'e2e4', cp: -35 }] });
    const engine = createEngine({ createTransport: fish.createTransport });
    await expect(engine.evaluate(START, 6)).resolves.toEqual({ cp: -35 });
  });

  it('rejects with "no-move" when the game is over', async () => {
    const fish = fakeStockfish({ lines: () => [] });
    const engine = createEngine({ createTransport: fish.createTransport });
    await expect(engine.bestMove(START, { depth: 1 })).rejects.toMatchObject({ code: 'no-move' });
  });

  it('answers questions one at a time, in the order they were asked', async () => {
    const fish = fakeStockfish({
      lines: (fen) => [{ move: fen === START ? 'e2e4' : 'g8f6', cp: 0 }],
    });
    const engine = createEngine({ createTransport: fish.createTransport });
    const other = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

    const answers = await Promise.all([
      engine.bestMove(START, { depth: 2 }),
      engine.bestMove(other, { depth: 2 }),
      engine.bestMove(START, { depth: 2 }),
    ]);

    expect(answers).toEqual(['e2e4', 'g8f6', 'e2e4']);
    expect(fish.workersStarted).toBe(1);
  });

  describe('when the worker fails', () => {
    it('times out, gives up on that worker, and a later question starts a fresh one', async () => {
      vi.useFakeTimers();
      try {
        let calls = 0;
        const fish = fakeStockfish({ onGo: () => (++calls === 1 ? 'silent' : 'answer') });
        const engine = createEngine({ createTransport: fish.createTransport, timeoutMs: 5_000 });

        const first = engine.bestMove(START, { depth: 4 });
        const failure = expect(first).rejects.toMatchObject({ code: 'timeout' });
        await vi.advanceTimersByTimeAsync(5_000);
        await failure;
        expect(fish.workersTerminated).toBe(1);

        await expect(engine.bestMove(START, { depth: 4 })).resolves.toBe('e2e4');
        expect(fish.workersStarted).toBe(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('rejects with "crashed" on a worker error, and a retry works', async () => {
      let calls = 0;
      const fish = fakeStockfish({ onGo: () => (++calls === 1 ? 'crash' : 'answer') });
      const engine = createEngine({ createTransport: fish.createTransport });

      const error = await engine.bestMove(START, { depth: 4 }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(EngineError);
      expect(error).toMatchObject({ code: 'crashed' });

      await expect(engine.bestMove(START, { depth: 4 })).resolves.toBe('e2e4');
    });

    it('rejects with "crashed" when the worker cannot even be created', async () => {
      const engine = createEngine({
        createTransport: () => {
          throw new Error('Worker is not defined');
        },
      });
      await expect(engine.bestMove(START, { depth: 1 })).rejects.toMatchObject({ code: 'crashed' });
    });

    it('lets queued questions run after one fails', async () => {
      let calls = 0;
      const fish = fakeStockfish({ onGo: () => (++calls === 1 ? 'crash' : 'answer') });
      const engine = createEngine({ createTransport: fish.createTransport });

      const first = engine.bestMove(START, { depth: 4 }).catch(() => 'failed');
      const second = engine.bestMove(START, { depth: 4 });

      await expect(first).resolves.toBe('failed');
      await expect(second).resolves.toBe('e2e4');
    });
  });

  it('stops the worker on dispose and starts a new one when asked again', async () => {
    const fish = fakeStockfish();
    const engine = createEngine({ createTransport: fish.createTransport });
    await engine.init();
    engine.dispose();
    expect(fish.workersTerminated).toBe(1);

    await expect(engine.bestMove(START, { depth: 1 })).resolves.toBe('e2e4');
    expect(fish.workersStarted).toBe(2);
  });
});
