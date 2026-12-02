import type { PieceSymbol } from 'chess.js';
import { createElement } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '../../components/cx';
import { BY_VALUE, describeCaptured } from './describe';
import type { Orientation } from './game-store';

const ROLE: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

/**
 * The pieces a player has taken, small, biggest first, same kind overlapping. `color` is the
 * colour of the pieces shown (the other side's). One spoken label for the whole row.
 */
export function CapturedPieces({
  name,
  pieces,
  color,
  className,
}: {
  name: string;
  pieces: readonly PieceSymbol[];
  color: Orientation;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const label = describeCaptured(t, i18n.language, name, pieces);
  if (!label) return null;
  return (
    <span role="img" aria-label={label} className={cx('flex items-center gap-1', className)}>
      {BY_VALUE.map((kind) => {
        const count = pieces.filter((taken) => taken === kind).length;
        return (
          count > 0 && (
            <span key={kind} aria-hidden="true" className="flex items-center">
              {Array.from({ length: count }, (_, i) => (
                <span key={i} className={cx('cg-wrap captured-piece', i > 0 && '-ml-3')}>
                  {createElement('piece', { className: `${ROLE[kind]} ${color}` })}
                </span>
              ))}
            </span>
          )
        );
      })}
    </span>
  );
}
