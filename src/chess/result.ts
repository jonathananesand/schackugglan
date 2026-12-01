import { Chess, type Color } from 'chess.js';

export type DrawReason =
  'stalemate' | 'insufficient-material' | 'threefold-repetition' | 'fifty-move';

export type GameResult =
  | { status: 'ongoing' }
  | { status: 'checkmate'; winner: Color }
  | { status: 'draw'; reason: DrawReason };

/**
 * Where the game stands on the board. Threefold repetition needs the move history, so pass a PGN
 * for that; a FEN alone cannot show it. Resignation and agreed draws are not on the board and are
 * handled elsewhere. Throws if the FEN or PGN is invalid.
 */
export function gameResult(source: { fen: string } | { pgn: string }): GameResult {
  const game = new Chess();
  if ('pgn' in source) game.loadPgn(source.pgn);
  else game.load(source.fen);

  if (game.isCheckmate()) return { status: 'checkmate', winner: game.turn() === 'w' ? 'b' : 'w' };
  if (game.isStalemate()) return { status: 'draw', reason: 'stalemate' };
  if (game.isInsufficientMaterial()) return { status: 'draw', reason: 'insufficient-material' };
  if (game.isThreefoldRepetition()) return { status: 'draw', reason: 'threefold-repetition' };
  if (game.isDrawByFiftyMoves()) return { status: 'draw', reason: 'fifty-move' };
  return { status: 'ongoing' };
}
