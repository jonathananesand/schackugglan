import type { Move, PieceSymbol } from 'chess.js';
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

/**
 * What one player just did, short enough for the line under their bar, e.g. "Tog springaren på f6".
 * The bar already says who moved, so there is no player and no start square.
 */
export function describeOwnMove(t: TFunction, move: Move): string {
  const params = { piece: t(`play.piece.${move.piece}`), to: move.to };

  const parts: string[] = [];
  if (move.isKingsideCastle()) parts.push(t('bar.castleShort'));
  else if (move.isQueensideCastle()) parts.push(t('bar.castleLong'));
  else if (move.captured) {
    parts.push(t('bar.capture', { ...params, captured: t(`play.piece.${move.captured}`) }));
  } else parts.push(t('bar.move', params));

  if (move.promotion) parts.push(t('bar.promoted', { piece: t(`play.pieceA.${move.promotion}`) }));
  if (move.san.endsWith('#')) parts.push(t('bar.mate'));
  else if (move.san.endsWith('+')) parts.push(t('bar.check'));
  return parts.join('. ');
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

/** Worth, highest first: the order captured pieces are shown and read in. */
export const BY_VALUE: readonly PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

/** "Räven har tagit: en springare och 2 bönder". Empty if nothing has been taken. */
export function describeCaptured(
  t: TFunction,
  locale: string,
  name: string,
  captured: readonly PieceSymbol[],
): string {
  const groups = BY_VALUE.flatMap((piece) => {
    const count = captured.filter((taken) => taken === piece).length;
    return count > 0 ? [t(`bar.taken.${piece as 'p'}`, { count })] : [];
  });
  if (groups.length === 0) return '';
  const pieces = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(groups);
  return t('bar.captured', { name, pieces });
}
