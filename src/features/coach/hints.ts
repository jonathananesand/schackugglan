import { Chess, type Move, type Square } from 'chess.js';
import {
  checksAvailable,
  colorOf,
  freeCaptures,
  hangingPieces,
  mateInOne,
  toSquares,
  type MoveSquares,
  type Side,
} from '../../chess/detectors';
import { EngineError, type Engine } from '../../engine/engine';
import { messageKeyFor, type HintMessageKey, type HintTier, type HintTopic } from './templates';

export type { HintMessageKey, HintTier } from './templates';

/** The one place for the numbers behind a tier 3 hint. */
export const HINT_SEARCH = {
  /** Search depth in plies. As deep as the Björn level thinks: quick, and sees a piece being taken. */
  depth: 8,
  /** The most time the search gets, so a slow tablet still answers. */
  movetimeMs: 1000,
  /** How many moves the engine ranks. The first that is legal and safe is the hint. */
  candidates: 5,
  /** A move counts as losing material when the engine rates it this many centipawns (a pawn) below the best. */
  maxLossCp: 100,
} as const;

export interface Hint {
  tier: HintTier;
  /** A key in `sv.json` and `en.json`: `t(hint.messageKey)`. A question for tiers 1 and 2. */
  messageKey: HintMessageKey;
  /** What to mark on the board. Tier 1: none. Tier 2: the squares to look at. Tier 3: `from` and `to`. */
  squares: Square[];
  /** Tier 3 only: the suggested move, ready to play. */
  move?: MoveSquares;
}

/**
 * A hint for `side` at the given tier. Each call stands alone: asking for tier 3 never needs tiers 1
 * and 2 first, and nothing escalates unless the caller asks. Tiers 1 and 2 come from the detectors
 * and never touch the engine, so they cannot fail. Tier 3 asks the engine once.
 *
 * Throws on an invalid FEN. Tier 3 also rejects with the engine's own error (`EngineError`: `timeout`,
 * `crashed`, `disposed`), and with `EngineError('no-move')` when `side` has no legal move to suggest,
 * because the game is over or it is not `side`'s turn.
 */
export async function getHint(
  fen: string,
  side: Side,
  tier: HintTier,
  engine: Engine,
): Promise<Hint> {
  if (tier === 3) return moveHint(fen, side, engine);
  const { topic, squares } = findTopic(fen, side);
  return { tier, messageKey: messageKeyFor(tier, topic), squares: tier === 2 ? squares : [] };
}

interface Finding {
  topic: HintTopic;
  squares: Square[];
}

/**
 * The first topic that fires, in the order a child should care: the king in check, mate, danger, a
 * free piece, check. A king in check comes first because every move has to deal with it.
 */
function findTopic(fen: string, side: Side): Finding {
  const checked = kingInCheck(fen, side);
  if (checked) return { topic: 'inCheck', squares: checked };
  const mates = mateInOne(fen, side);
  if (mates.length > 0) return { topic: 'mate', squares: unique(mates.map((m) => m.from)) };
  const hanging = hangingPieces(fen, side);
  if (hanging.length > 0)
    return { topic: 'hanging', squares: unique(hanging.map((p) => p.square)) };
  const captures = freeCaptures(fen, side);
  if (captures.length > 0)
    return { topic: 'capture', squares: unique(captures.map((c) => c.target)) };
  const checks = checksAvailable(fen, side);
  if (checks.length > 0) return { topic: 'check', squares: unique(checks.map((m) => m.from)) };
  return { topic: 'generic', squares: [] };
}

/** The king of `side` and the pieces giving check, when `side` is to move and in check. */
function kingInCheck(fen: string, side: Side): Square[] | null {
  const game = new Chess(fen);
  if (game.turn() !== colorOf(side) || !game.isCheck()) return null;
  const king = game.findPiece({ type: 'k', color: colorOf(side) })[0];
  if (!king) return null;
  return unique([king, ...game.attackers(king, game.turn() === 'w' ? 'b' : 'w')]);
}

function unique(squares: Square[]): Square[] {
  return [...new Set(squares)].sort();
}

async function moveHint(fen: string, side: Side, engine: Engine): Promise<Hint> {
  const game = new Chess(fen);
  const legal = game.moves({ verbose: true });
  const first = legal[0];
  if (!first || game.turn() !== colorOf(side)) throw new EngineError('no-move');

  const lines = await engine.candidates(fen, {
    depth: HINT_SEARCH.depth,
    movetimeMs: HINT_SEARCH.movetimeMs,
    multiPv: HINT_SEARCH.candidates,
  });
  // The engine reports the best line first. Its scores are compared anyway, so a hint never rests on the order.
  const best = Math.max(...lines.map((line) => line.cp));
  const playable = lines.flatMap((line) => {
    const move = legal.find((candidate) => uci(candidate) === line.move);
    return move ? [{ move, cp: line.cp }] : [];
  });
  const safe = playable.find((candidate) => best - candidate.cp <= HINT_SEARCH.maxLossCp);
  const chosen = (safe ?? playable[0])?.move ?? first;

  const move = toSquares(chosen);
  return { tier: 3, messageKey: messageKeyFor(3, 'generic'), squares: [move.from, move.to], move };
}

function uci(move: Move): string {
  return move.from + move.to + (move.promotion ?? '');
}
