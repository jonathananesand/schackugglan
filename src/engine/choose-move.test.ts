import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { chooseMove } from './choose-move';
import { FakeEngine } from './fake-engine';
import type { Line } from './engine';
import { LEVELS, type Level } from './levels';
import { seededRng } from './rng';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** A level for tests, so they do not move when the real levels are tuned. */
const level = (overrides: Partial<Level> = {}): Level => ({
  id: 1,
  depth: 2,
  movetimeMs: 100,
  multiPv: 4,
  mistakeChance: 0,
  mistakeWindowCp: 300,
  ...overrides,
});

const lines: Line[] = [
  { move: 'e2e4', cp: 50 },
  { move: 'd2d4', cp: 40 },
  { move: 'g1f3', cp: -100 },
  { move: 'a2a3', cp: -900 },
];

describe('chooseMove', () => {
  it('plays the engine’s best line when the level never makes a mistake', async () => {
    const engine = new FakeEngine(() => lines);
    const rng = seededRng(1);
    for (let i = 0; i < 50; i++) {
      expect(await chooseMove(engine, START, level({ mistakeChance: 0 }), rng)).toBe('e2e4');
    }
  });

  it('makes a mistake about as often as the level says', async () => {
    const engine = new FakeEngine(() => lines);
    const rng = seededRng(42);
    const trials = 2000;
    let mistakes = 0;
    for (let i = 0; i < trials; i++) {
      if ((await chooseMove(engine, START, level({ mistakeChance: 0.3 }), rng)) !== 'e2e4') {
        mistakes += 1;
      }
    }
    expect(mistakes / trials).toBeGreaterThan(0.27);
    expect(mistakes / trials).toBeLessThan(0.33);
  });

  it('picks a mistake from the engine’s own candidates and inside the level’s window', async () => {
    const engine = new FakeEngine(() => lines);
    const rng = seededRng(7);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      seen.add(
        await chooseMove(engine, START, level({ mistakeChance: 1, mistakeWindowCp: 200 }), rng),
      );
    }
    // d2d4 (-10) and g1f3 (-150) are within 200 centipawns of the best. a2a3 (-950) is not.
    expect([...seen].sort()).toEqual(['d2d4', 'g1f3']);
  });

  it('prefers the worse-looking moves when it makes a mistake, like a child who blunders', async () => {
    const engine = new FakeEngine(() => [
      { move: 'e2e4', cp: 50 },
      { move: 'd2d4', cp: 45 }, // 5 worse: a quiet alternative
      { move: 'a2a3', cp: -350 }, // 400 worse: hangs a piece
    ]);
    const rng = seededRng(5);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      const move = await chooseMove(
        engine,
        START,
        level({ mistakeChance: 1, mistakeWindowCp: 500 }),
        rng,
      );
      counts[move] = (counts[move] ?? 0) + 1;
    }
    expect(counts['a2a3']).toBeGreaterThan(counts['d2d4']! * 3);
    expect(counts['d2d4']).toBeGreaterThan(0); // quiet mistakes still happen
  });

  it('plays the least bad alternative when nothing is inside the window', async () => {
    const engine = new FakeEngine(() => [
      { move: 'e2e4', cp: 50 },
      { move: 'g1f3', cp: -500 },
      { move: 'a2a3', cp: -900 },
    ]);
    const move = await chooseMove(
      engine,
      START,
      level({ mistakeChance: 1, mistakeWindowCp: 100 }),
      seededRng(3),
    );
    expect(move).toBe('g1f3');
  });

  it('plays the only move when there is only one', async () => {
    const engine = new FakeEngine(() => [{ move: 'e2e4', cp: 0 }]);
    expect(await chooseMove(engine, START, level({ mistakeChance: 1 }), seededRng(1))).toBe('e2e4');
  });

  it('asks the engine with the level’s limits', async () => {
    const engine = new FakeEngine(() => lines);
    await chooseMove(engine, START, level({ depth: 5, movetimeMs: 250, multiPv: 3 }), seededRng(1));
    expect(engine.asked[0]?.limits).toMatchObject({ depth: 5, movetimeMs: 250, multiPv: 3 });
  });

  it('always returns a legal move in real positions, at every level', async () => {
    const fens = [
      START,
      'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
      '8/P7/8/8/8/8/k6K/8 w - - 0 1', // a promotion is available
      '4k3/8/8/8/8/8/4q3/4K3 w - - 0 1', // check, and only one legal move
    ];
    const rng = seededRng(99);
    for (const fen of fens) {
      const legal = new Chess(fen)
        .moves({ verbose: true })
        .map((m) => m.from + m.to + (m.promotion ?? ''));
      for (const lvl of LEVELS) {
        for (let i = 0; i < 20; i++) {
          const move = await chooseMove(new FakeEngine(), fen, lvl, rng);
          expect(legal, `${fen} ${move}`).toContain(move);
        }
      }
    }
  });
});

describe('levels', () => {
  it('has five levels, each stronger than the last', () => {
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5]);
    for (let i = 1; i < LEVELS.length; i++) {
      const [weaker, stronger] = [LEVELS[i - 1]!, LEVELS[i]!];
      expect(stronger.mistakeChance).toBeLessThanOrEqual(weaker.mistakeChance);
      expect(stronger.depth).toBeGreaterThanOrEqual(weaker.depth);
      expect(stronger.mistakeWindowCp).toBeLessThanOrEqual(weaker.mistakeWindowCp);
    }
  });
});
