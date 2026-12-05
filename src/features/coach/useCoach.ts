import { Chess } from 'chess.js';
import { useState } from 'react';
import type { Opponent, PlayedMove } from '../play/game-store';
import { afterKidMove, NO_MEMORY, type CoachMemory, type CoachNotice } from './coach';

export interface CoachOptions {
  /** The game's move list. A new array for every move, takeback and new game, as the store does. */
  moves: readonly PlayedMove[];
  /** Null in a game for two: the owl has no switch there and says nothing. */
  opponent: Opponent | null;
  /** "Ugglan hjälper mig". With it off the owl never speaks up and never cheers. */
  owlHelps: boolean;
  /** Tells a new game from a takeback: both can make the list shorter. */
  gameNo: number;
  over: boolean;
}

interface Seen {
  moves: readonly PlayedMove[];
  gameNo: number;
  memory: CoachMemory;
  notice: CoachNotice | null;
}

const same = (a: PlayedMove, b: PlayedMove) =>
  a.from === b.from && a.to === b.to && a.promotion === b.promotion;
const isPrefix = (short: readonly PlayedMove[], long: readonly PlayedMove[]) =>
  short.length <= long.length &&
  short.every((move, i) => long[i] !== undefined && same(move, long[i]));

/** The position before the move at `index`, for the child to have seen it. */
function fenBefore(moves: readonly PlayedMove[], index: number): string {
  const game = new Chess();
  for (const move of moves.slice(0, index)) game.move(move);
  return game.fen();
}

function follow(seen: Seen, { moves, opponent, owlHelps, gameNo, over }: CoachOptions): Seen {
  if (gameNo !== seen.gameNo || !(isPrefix(seen.moves, moves) || isPrefix(moves, seen.moves))) {
    return { moves, gameNo, memory: NO_MEMORY, notice: null };
  }
  const quiet = { ...seen, moves, notice: null };
  if (!owlHelps || !opponent || over) return quiet;
  // A takeback: whatever the owl said was about a move that is no longer there.
  if (moves.length < seen.moves.length) return quiet;
  if (moves.length === seen.moves.length) return { ...seen, moves };

  // One move more, or (after a reload of the hook) several at once, which the owl lets pass.
  if (moves.length !== seen.moves.length + 1) return quiet;
  const index = seen.moves.length;
  const played = moves[index];
  if (!played) return quiet;
  const mover = index % 2 === 0 ? 'white' : 'black';
  const side = opponent.plays === 'white' ? 'black' : 'white';
  // The computer's move: what the owl said about the child's last move still stands.
  if (mover !== side) return { ...seen, moves };

  const { notice, memory } = afterKidMove(seen.memory, {
    before: fenBefore(moves, index),
    played,
    side,
  });
  return { moves, gameNo, memory, notice };
}

/**
 * What the owl says on its own right now, or null: a speak-up or a cheer about the child's last
 * move. It stays until the child moves again, takes the move back or starts another game, and it
 * goes at once when the game ends. Only the child's own moves are looked at. Never when help is
 * off, and never in a game for two.
 */
export function useCoach(options: CoachOptions): CoachNotice | null {
  const [seen, setSeen] = useState<Seen>({
    moves: options.moves,
    gameNo: options.gameNo,
    memory: NO_MEMORY,
    notice: null,
  });
  // Worked out while rendering, not in an effect: the notice belongs to exactly this move list.
  if (
    seen.moves !== options.moves ||
    seen.gameNo !== options.gameNo ||
    ((options.over || !options.owlHelps || !options.opponent) && seen.notice)
  ) {
    const next = follow(seen, options);
    setSeen(next);
    return next.notice;
  }
  return seen.notice;
}
