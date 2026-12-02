import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';
import type { TFunction } from 'i18next';
import type { LevelId } from '../../engine/levels';
import type { GameView, Opponent } from './game-store';

/** What the result screen says and shows about a finished game. */
export interface Ending {
  /** Which picture: a win (hung medal), a loss (trophy for the other side) or a draw. */
  kind: 'win' | 'loss' | 'draw';
  /** The animal in the picture, or null in a game for two (the default figure is used then). */
  animal: LevelId | null;
  title: string;
  line: string;
  /** Something to learn from this ending, when there is something to say. */
  tip?: string;
  /** Another animal to try next: stronger after a win, weaker after a loss. */
  suggestion?: { level: LevelId; text: string };
}

export interface EndingInput {
  view: Pick<GameView, 'fen' | 'turn' | 'last' | 'result'>;
  /** How many moves (by either side) were played. */
  plies: number;
  /** The computer opponent, or null in a game for two. */
  opponent: Opponent | null;
}

const PIECE_NAME = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' } as const;

/** The piece that gives the mate. The one that just moved, unless a different one is the checker. */
function matingPiece(fen: string, last: Move | undefined, winner: Color) {
  const game = new Chess(fen);
  const king = game
    .board()
    .flat()
    .find((square) => square?.type === 'k' && square.color !== winner)?.square;
  if (!king) return undefined;
  const attackers = game.attackers(king, winner);
  const from = last && attackers.includes(last.to) ? last.to : attackers[0];
  const piece = from && game.get(from)?.type;
  return piece && piece !== 'k' ? (piece as Exclude<PieceSymbol, 'k'>) : undefined;
}

const next = (level: LevelId, step: 1 | -1) => (level + step) as LevelId;

/** The words for a finished game. Empty-handed (`null`) while it is still going. */
export function describeEnding(
  t: TFunction,
  { view, plies, opponent }: EndingInput,
): Ending | null {
  const { result } = view;
  if (result.status === 'ongoing') return null;

  const animal = opponent?.level ?? null;
  const name = (level: LevelId) => t(`result.animal.${level}`);
  const side = (color: Color) => t(color === 'w' ? 'play.side.white' : 'play.side.black');

  if (result.status === 'checkmate') {
    const winner = result.winner;
    const n = winner === 'w' ? Math.ceil(plies / 2) : Math.floor(plies / 2);
    if (!opponent) {
      return {
        kind: 'win',
        animal: null,
        title: t('result.friend.title', { side: side(winner) }),
        line: t('result.friend.line', { n }),
      };
    }
    const childWon = (opponent.plays === 'white') === (winner === 'b');
    if (childWon) {
      const stronger = opponent.level < 5 ? next(opponent.level, 1) : undefined;
      return {
        kind: 'win',
        animal: opponent.level,
        title: t('result.win.title', { animal: name(opponent.level) }),
        line: t('result.win.line', { n }),
        ...(stronger && {
          suggestion: { level: stronger, text: t('result.harder', { animal: name(stronger) }) },
        }),
      };
    }
    const piece = matingPiece(view.fen, view.last, winner);
    const weaker = opponent.level > 1 ? next(opponent.level, -1) : undefined;
    return {
      kind: 'loss',
      animal: opponent.level,
      title: t('result.loss.title', { animal: name(opponent.level) }),
      line: t('result.loss.line'),
      ...(piece && {
        tip: t(`result.tip.${PIECE_NAME[piece]}`, { animal: name(opponent.level) }),
      }),
      ...(weaker && {
        suggestion: { level: weaker, text: t('result.easier', { animal: name(weaker) }) },
      }),
    };
  }

  if (result.reason !== 'stalemate') {
    const line = {
      'insufficient-material': 'result.draw.material',
      'threefold-repetition': 'result.draw.repetition',
      'fifty-move': 'result.draw.fifty',
    } as const;
    return { kind: 'draw', animal, title: t('result.draw.title'), line: t(line[result.reason]) };
  }

  // The side to move is the one that could not. Only the child's own stalemate teaches something.
  const stuck = view.turn;
  const childStuck = opponent !== null && opponent.plays !== stuck;
  const title = t('result.stalemate.title');
  if (!opponent) {
    const side = t(stuck === 'white' ? 'play.side.white' : 'play.side.black');
    return { kind: 'draw', animal, title, line: t('result.stalemate.lineSide', { side }) };
  }
  if (childStuck) return { kind: 'draw', animal, title, line: t('result.stalemate.lineYou') };
  return {
    kind: 'draw',
    animal,
    title,
    line: t('result.stalemate.line', { animal: name(opponent.level) }),
    tip: t('result.stalemate.tip'),
  };
}
