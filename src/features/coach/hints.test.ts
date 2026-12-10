import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { EngineError } from '../../engine/engine';
import { FakeEngine } from '../../engine/fake-engine';
import { seededRng } from '../../engine/rng';
import { getHint, HINT_SEARCH } from './hints';

const MATE_IN_ONE = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
const HANGING_KNIGHT = '4k3/8/8/4p3/3N4/8/8/4K3 w - - 0 1';
const FREE_CAPTURE = '4k3/8/8/3p4/8/8/3R4/4K3 w - - 0 1';
const CHECK_ONLY = '4k3/8/8/8/8/8/3R4/4K3 w - - 0 1';
const IN_CHECK = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1';
const IN_CHECK_BY_KNIGHT = '6k1/8/8/8/8/3n4/8/4K3 w - - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('getHint, tier 1: a question', () => {
  it.each([
    ['a mate in one', MATE_IN_ONE, 'coach.hint.tier1.mate'],
    ['a piece that can be taken', HANGING_KNIGHT, 'coach.hint.tier1.hanging'],
    ['a free capture', FREE_CAPTURE, 'coach.hint.tier1.capture'],
    ['a check', CHECK_ONLY, 'coach.hint.tier1.check'],
    ['a king in check', IN_CHECK, 'coach.hint.tier1.inCheck'],
    ['nothing in particular', START, 'coach.hint.tier1.generic'],
  ] as const)('asks the question for %s', async (_name, fen, messageKey) => {
    const hint = await getHint(fen, 'white', 1, new FakeEngine());
    expect(hint).toEqual({ tier: 1, messageKey, squares: [] });
  });

  it('never asks the engine', async () => {
    const engine = new FakeEngine();
    await getHint(MATE_IN_ONE, 'white', 1, engine);
    expect(engine.asked).toEqual([]);
  });

  it('picks the question of the most important finding when several fire', async () => {
    // The knight is hanging, but the rook also has a mate in one: the mate comes first.
    const fen = '6k1/5ppp/8/4p3/3N4/8/8/R3K3 w - - 0 1';
    const hint = await getHint(fen, 'white', 1, new FakeEngine());
    expect(hint.messageKey).toBe('coach.hint.tier1.mate');
  });
});

describe('getHint, a king in check', () => {
  it('asks about the check before anything else, also when a piece hangs', async () => {
    // The white knight on a4 hangs to the pawn on b5, but the king in check is what to deal with first.
    const fen = '4r1k1/8/8/1p6/N7/8/8/4K3 w - - 0 1';
    const hint = await getHint(fen, 'white', 1, new FakeEngine());
    expect(hint.messageKey).toBe('coach.hint.tier1.inCheck');
  });

  it('is for the side to move only: the other king in check does not count', async () => {
    const hint = await getHint(IN_CHECK, 'black', 1, new FakeEngine());
    expect(hint.messageKey).not.toBe('coach.hint.tier1.inCheck');
  });

  it('still gives a legal move at tier 3', async () => {
    const hint = await getHint(IN_CHECK, 'white', 3, new FakeEngine());
    expect(hint.messageKey).toBe('coach.hint.tier3.move');
    expect(hint.move).toBeDefined();
  });
});

describe('getHint, tier 2: the squares to look at', () => {
  it.each([
    ['the piece that can mate', MATE_IN_ONE, 'coach.hint.tier2.mate', ['a1']],
    ['the piece in danger', HANGING_KNIGHT, 'coach.hint.tier2.hanging', ['d4']],
    ['the piece that can be taken', FREE_CAPTURE, 'coach.hint.tier2.capture', ['d5']],
    ['the piece that can give check', CHECK_ONLY, 'coach.hint.tier2.check', ['d2']],
    ['the king and the piece giving check', IN_CHECK, 'coach.hint.tier2.inCheck', ['e1', 'e8']],
    [
      'the king and a knight giving check',
      IN_CHECK_BY_KNIGHT,
      'coach.hint.tier2.inCheck',
      ['d3', 'e1'],
    ],
    ['nothing in the generic case', START, 'coach.hint.tier2.generic', []],
  ] as const)('marks %s', async (_name, fen, messageKey, squares) => {
    const hint = await getHint(fen, 'white', 2, new FakeEngine());
    expect(hint).toEqual({ tier: 2, messageKey, squares });
  });

  it('marks each square once, in order, when several pieces qualify', async () => {
    // Both rooks can give check, the one on d2 in two ways.
    const hint = await getHint('4k3/8/8/8/8/8/3R3R/4K3 w - - 0 1', 'white', 2, new FakeEngine());
    expect(hint.squares).toEqual(['d2', 'h2']);
  });

  it('does not give the move away and never asks the engine', async () => {
    const engine = new FakeEngine();
    const hint = await getHint(MATE_IN_ONE, 'white', 2, engine);
    expect(hint).not.toHaveProperty('move');
    expect(engine.asked).toEqual([]);
  });
});

/** An engine that answers with the given lines (best first, as the real one does). */
function engineSaying(...lines: [move: string, cp: number][]): FakeEngine {
  return new FakeEngine(() => lines.map(([move, cp]) => ({ move, cp })));
}

describe('getHint, tier 3: the move', () => {
  it("gives the engine's best move as squares, with the message for a move", async () => {
    const engine = engineSaying(['e2e4', 30], ['d2d4', 20]);
    const hint = await getHint(START, 'white', 3, engine);
    expect(hint).toEqual({
      tier: 3,
      messageKey: 'coach.hint.tier3.move',
      squares: ['e2', 'e4'],
      move: { from: 'e2', to: 'e4' },
    });
  });

  it('asks the engine once, with the shared hint search limits', async () => {
    const engine = engineSaying(['e2e4', 30]);
    await getHint(START, 'white', 3, engine);
    expect(engine.asked).toEqual([
      {
        fen: START,
        limits: {
          depth: HINT_SEARCH.depth,
          movetimeMs: HINT_SEARCH.movetimeMs,
          multiPv: HINT_SEARCH.candidates,
        },
      },
    ]);
  });

  it('keeps the promotion piece of a promoting move', async () => {
    const hint = await getHint(
      '8/4P2k/8/8/8/8/8/4K3 w - - 0 1',
      'white',
      3,
      engineSaying(['e7e8q', 900]),
    );
    expect(hint.move).toEqual({ from: 'e7', to: 'e8', promotion: 'q' });
    expect(hint.squares).toEqual(['e7', 'e8']);
  });

  it('skips a candidate that is not a legal move', async () => {
    // The pawn cannot jump to e5, and a rook move from a square without a rook is not a move.
    const engine = engineSaying(['e2e5', 90], ['a4a5', 80], ['g1f3', 70]);
    const hint = await getHint(START, 'white', 3, engine);
    expect(hint.move).toEqual({ from: 'g1', to: 'f3' });
  });

  it('skips a candidate that loses material compared with the others', async () => {
    // Not trusting the order: a2a3 comes first but the engine thinks it costs a knight.
    const engine = engineSaying(['a2a3', -300], ['b1c3', 20], ['d2d4', 10]);
    const hint = await getHint(START, 'white', 3, engine);
    expect(hint.move).toEqual({ from: 'b1', to: 'c3' });
  });

  it('accepts a candidate that is only a little worse than the best', async () => {
    const engine = engineSaying(['a2a3', -10], ['b1c3', -20]);
    const hint = await getHint(START, 'white', 3, engine);
    expect(hint.move).toEqual({ from: 'a2', to: 'a3' });
  });

  it('still returns a legal move when the engine offers none that is legal', async () => {
    for (const engine of [engineSaying(), engineSaying(['e2e5', 10], ['zzzz', 0])]) {
      const hint = await getHint(START, 'white', 3, engine);
      expect(legalMoves(START)).toContainEqual(hint.move);
    }
  });

  it('passes on what the engine throws', async () => {
    const engine = new FakeEngine();
    engine.candidates = () => Promise.reject(new EngineError('timeout'));
    await expect(getHint(START, 'white', 3, engine)).rejects.toMatchObject({ code: 'timeout' });
  });

  it('rejects with no-move when the side has nothing to play, without asking the engine', async () => {
    const mated = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    const engine = new FakeEngine();
    await expect(getHint(mated, 'white', 3, engine)).rejects.toMatchObject({ code: 'no-move' });
    await expect(getHint(START, 'black', 3, engine)).rejects.toMatchObject({ code: 'no-move' });
    expect(engine.asked).toEqual([]);
  });
});

describe('getHint, escalation', () => {
  it('only asks the engine for tier 3, and every tier stands on its own', async () => {
    const engine = engineSaying(['e2e4', 30]);
    const tiers = [3, 1, 2] as const;
    const hints = [];
    for (const tier of tiers) hints.push(await getHint(START, 'white', tier, engine));
    expect(hints.map((hint) => hint.tier)).toEqual([3, 1, 2]);
    expect(engine.asked).toHaveLength(1);
  });
});

function legalMoves(fen: string) {
  return new Chess(fen)
    .moves({ verbose: true })
    .map(({ from, to, promotion }) => ({ from, to, ...(promotion && { promotion }) }));
}

describe('getHint, tier 3 over random positions', () => {
  it('always returns a legal move when there is one', async () => {
    const rng = seededRng(20261205);
    let checked = 0;
    for (let game = 0; game < 120; game++) {
      const chess = new Chess();
      const plies = Math.floor(rng() * 80);
      for (let ply = 0; ply < plies && !chess.isGameOver(); ply++) {
        const moves = chess.moves();
        chess.move(moves[Math.floor(rng() * moves.length)]!);
      }
      if (chess.moves().length === 0) continue;
      const fen = chess.fen();
      const side = chess.turn() === 'w' ? 'white' : 'black';
      // Engines that are right, empty, nonsense, and ranked backwards.
      const engines = [
        new FakeEngine(),
        engineSaying(),
        engineSaying(['a1a1', 50], ['h9h1', 40]),
        new FakeEngine((position) =>
          new Chess(position)
            .moves({ verbose: true })
            .reverse()
            .map((move, index) => ({
              move: move.from + move.to + (move.promotion ?? ''),
              cp: 10 * index,
            })),
        ),
      ];
      for (const engine of engines) {
        const hint = await getHint(fen, side, 3, engine);
        expect(legalMoves(fen), fen).toContainEqual(hint.move);
        expect(hint.squares).toEqual([hint.move!.from, hint.move!.to]);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(300);
    // About 480 hints over chess.js move generation: ~2s on a laptop, but it went past the default
    // 5s on a CI runner that was also running every other test file.
  }, 30_000);
});
