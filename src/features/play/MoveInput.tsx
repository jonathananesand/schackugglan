import { Chess, type Square } from 'chess.js';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { positionInfo } from '../../chess/moves';
import { Button } from '../../components/Button';

interface MoveInputProps {
  fen: string;
  disabled: boolean;
  onMove: (from: Square, to: Square) => void;
}

const selectClasses =
  'min-h-12 w-full rounded-lg border-2 border-border bg-surface px-3 text-base text-ink ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * Moves without a pointer: pick a piece, pick where it goes. The board itself can only be used
 * with a finger or a mouse, so this is the way in for the keyboard and for screen readers.
 */
export function MoveInput({ fen, disabled, onMove }: MoveInputProps) {
  const { t } = useTranslation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { destinations } = positionInfo(fen);
  const board = new Chess(fen);
  const pieceName = (square: Square) => {
    const piece = board.get(square);
    return piece ? t(`play.piece.${piece.type}`) : '';
  };
  const sources = [...destinations.keys()].sort();
  // A selection from the previous position may no longer be valid.
  const targets = destinations.get(from as Square) ?? [];
  const validFrom = targets.length > 0 ? from : '';
  const validTo = targets.includes(to as Square) ? to : '';

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!validFrom || !validTo) return;
    onMove(validFrom as Square, validTo as Square);
    setFrom('');
    setTo('');
  }

  return (
    <details className="rounded-lg border-2 border-border p-3">
      <summary className="min-h-12 cursor-pointer py-2 font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus">
        {t('play.keyboard.summary')}
      </summary>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1 font-bold">
          {t('play.keyboard.from')}
          <select
            className={selectClasses}
            value={validFrom}
            disabled={disabled}
            onChange={(event) => {
              setFrom(event.target.value);
              setTo('');
            }}
          >
            <option value="">{t('play.keyboard.choose')}</option>
            {sources.map((square) => (
              <option key={square} value={square}>
                {t('play.keyboard.option', { square, piece: pieceName(square) })}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-bold">
          {t('play.keyboard.to')}
          <select
            className={selectClasses}
            value={validTo}
            disabled={disabled || !validFrom}
            onChange={(event) => setTo(event.target.value)}
          >
            <option value="">{t('play.keyboard.choose')}</option>
            {targets.map((square) => (
              <option key={square} value={square}>
                {square}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={disabled || !validFrom || !validTo}>
          {t('play.keyboard.go')}
        </Button>
      </form>
    </details>
  );
}
