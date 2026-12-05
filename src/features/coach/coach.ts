import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { hangingPieces, mateInOne, type MoveSquares, type Side } from '../../chess/detectors';

/**
 * What the owl says on its own after the child's move, when "Ugglan hjälper mig" is on. A speak-up
 * is a question about something big (a piece about to be lost, a mate in 1 that was there). A cheer
 * is a fact about the move ("Du tog en löpare!"), never a verdict. At most one of them per move.
 * The words are in `notice-text.ts`; this file only decides.
 */
export type CoachNotice =
  | { kind: 'speakUp'; topic: 'hanging'; piece: 'q' | 'r' | 'b' | 'n'; square: Square }
  | { kind: 'speakUp'; topic: 'mate' }
  | { kind: 'cheer'; fact: 'capture' | 'promotion'; piece: PieceSymbol }
  | { kind: 'cheer'; fact: 'check' | 'castle' };

/** What the owl remembers across the child's moves, to stay out of the way. */
export interface CoachMemory {
  /** The child's moves so far, quiet ones included. A takeback does not take one away. */
  moves: number;
  /** The value of `moves` at the last speak-up, or null if it has not spoken yet. */
  lastSpokeAt: number | null;
  /** The positions (without move counters) the owl has spoken about, as the child saw them before moving. */
  spoken: readonly string[];
}

export const NO_MEMORY: CoachMemory = { moves: 0, lastSpokeAt: null, spoken: [] };

/** The owl speaks up at most once per this many of the child's moves. */
export const SPEAK_UP_EVERY = 4;

/** Pieces worth an interruption. Pawns are not, and the king is never "lost". */
const WORTH: Partial<Record<PieceSymbol, number>> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const WORTH_SPEAKING_UP = ['q', 'r', 'b', 'n'] as const;

/** The position as a place to be in: the FEN without the move counters. */
const positionKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export interface KidMove {
  /** The position the child saw before moving. */
  before: string;
  played: MoveSquares;
  /** The child's colour. */
  side: Side;
}

/**
 * Decides what, if anything, the owl says after the child has played `played` from `before`. Pure:
 * the new memory is returned and the caller keeps it. Only for the child's own moves, and only
 * when the child has chosen to have help.
 *
 * Speak-up (one of): the child had a mate in 1 and did not play it; or a queen, rook, bishop or
 * knight of theirs can now be won by the opponent and is worth more than whatever the move just
 * took. At most once per `SPEAK_UP_EVERY` of the child's moves, never twice for the same position,
 * and never when the game is over. A speak-up on a move replaces the cheer that move would get.
 * Cheer (one of, in this order): a promotion, a capture, a check, castling.
 */
export function afterKidMove(
  memory: CoachMemory,
  { before, played, side }: KidMove,
): { notice: CoachNotice | null; memory: CoachMemory } {
  const next: CoachMemory = { ...memory, moves: memory.moves + 1 };

  const game = new Chess(before);
  let move;
  try {
    move = game.move(played);
  } catch {
    return { notice: null, memory: next };
  }
  // The result screen has the last word on a finished game.
  if (game.isGameOver()) return { notice: null, memory: next };

  const key = positionKey(before);
  const mayTalk =
    (memory.lastSpokeAt === null || next.moves - memory.lastSpokeAt >= SPEAK_UP_EVERY) &&
    !memory.spoken.includes(key);
  if (mayTalk) {
    const notice = speakUp(before, game.fen(), played, side, move.captured);
    if (notice) {
      return {
        notice,
        memory: { ...next, lastSpokeAt: next.moves, spoken: [...memory.spoken, key] },
      };
    }
  }

  return { notice: cheer(move), memory: next };
}

function speakUp(
  before: string,
  after: string,
  played: MoveSquares,
  side: Side,
  captured: PieceSymbol | undefined,
): CoachNotice | null {
  const mates = mateInOne(before, side);
  const gaveMate = mates.some(
    (mate) =>
      mate.from === played.from && mate.to === played.to && mate.promotion === played.promotion,
  );
  if (mates.length > 0 && !gaveMate) return { kind: 'speakUp', topic: 'mate' };

  // Worth more than what this move took, so a rook that takes a queen is not nagged about.
  const won = captured ? (WORTH[captured] ?? 0) : 0;
  const endangered = hangingPieces(after, side)
    .filter(
      (found) =>
        (WORTH_SPEAKING_UP as readonly string[]).includes(found.piece) &&
        (WORTH[found.piece] ?? 0) > won,
    )
    .sort((a, b) => (WORTH[b.piece] ?? 0) - (WORTH[a.piece] ?? 0))[0];
  return endangered
    ? {
        kind: 'speakUp',
        topic: 'hanging',
        piece: endangered.piece as 'q' | 'r' | 'b' | 'n',
        square: endangered.square,
      }
    : null;
}

function cheer(move: ReturnType<Chess['move']>): CoachNotice | null {
  if (move.promotion) return { kind: 'cheer', fact: 'promotion', piece: move.promotion };
  if (move.captured) return { kind: 'cheer', fact: 'capture', piece: move.captured };
  if (move.san.endsWith('+')) return { kind: 'cheer', fact: 'check' };
  if (move.isKingsideCastle() || move.isQueensideCastle()) return { kind: 'cheer', fact: 'castle' };
  return null;
}
