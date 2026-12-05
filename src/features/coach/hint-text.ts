import { Chess } from 'chess.js';
import type { TFunction } from 'i18next';
import type { MoveSquares } from '../../chess/detectors';

/**
 * The suggested move in words ("Flytta springaren från g1 till f3."), because an arrow on the board
 * is no use to a child who listens with a screen reader, and the bubble should say it as well.
 */
export function describeHintMove(t: TFunction, fen: string, move: MoveSquares): string {
  const piece = new Chess(fen).get(move.from)?.type ?? 'p';
  return t('coach.hint.move', {
    piece: t(`play.piece.${piece}`),
    from: move.from,
    to: move.to,
  });
}
