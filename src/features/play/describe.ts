import type { Move } from 'chess.js';
import type { TFunction } from 'i18next';
import type { GameResult } from '../../chess/result';

const side = (color: 'w' | 'b') => (color === 'w' ? 'play.side.white' : 'play.side.black');

/** A full sentence for the screen and for screen readers, e.g. "Vit flyttade bonden från e2 till e4." */
export function describeMove(t: TFunction, move: Move): string {
  const params = { side: t(side(move.color)), from: move.from, to: move.to };
  const piece = t(`play.piece.${move.piece}`);

  const parts: string[] = [];
  if (move.isKingsideCastle()) parts.push(t('play.announce.castleShort', params));
  else if (move.isQueensideCastle()) parts.push(t('play.announce.castleLong', params));
  else if (move.captured) {
    parts.push(
      t('play.announce.capture', { ...params, piece, captured: t(`play.pieceA.${move.captured}`) }),
    );
  } else parts.push(t('play.announce.move', { ...params, piece }));

  if (move.promotion)
    parts.push(t('play.announce.promoted', { piece: t(`play.pieceA.${move.promotion}`) }));
  if (move.san.endsWith('#')) parts.push(t('play.announce.mate'));
  else if (move.san.endsWith('+')) parts.push(t('play.announce.check'));
  return parts.join(' ');
}

/** The end-of-game sentence, or an empty string while the game is still going. */
export function describeResult(t: TFunction, result: GameResult): string {
  if (result.status === 'ongoing') return '';
  if (result.status === 'checkmate') {
    return t('play.result.checkmate', { winner: t(side(result.winner)) });
  }
  switch (result.reason) {
    case 'stalemate':
      return t('play.result.stalemate');
    case 'insufficient-material':
      return t('play.result.insufficientMaterial');
    case 'threefold-repetition':
      return t('play.result.threefoldRepetition');
    case 'fifty-move':
      return t('play.result.fiftyMove');
  }
}
