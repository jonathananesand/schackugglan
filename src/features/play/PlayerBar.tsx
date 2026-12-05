import type { PieceSymbol } from 'chess.js';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '../../components/cx';
import { CapturedPieces } from './CapturedPieces';
import { Dots } from './Dots';
import type { Orientation } from './game-store';

export interface PlayerBarProps {
  /** Shown, and the name of the bar for screen readers. */
  name: string;
  /** The picture in the circle. */
  avatar: ReactNode;
  /** Colour classes for the circle. */
  avatarClass: string;
  /** Which colour this player has. */
  color: Orientation;
  /** The Vit/Svart chip. Left out where the name already says it. */
  showColor: boolean;
  /** Strength of a computer opponent, in dots. */
  level?: number;
  /** It is this player's turn: the avatar gets its ring. */
  active: boolean;
  /** Shows the "Din tur" pill. */
  yourTurn: boolean;
  /** The computer is working out its move. Replaces the move line. */
  thinking: boolean;
  /** What this player just did, or empty. */
  line: string;
  /** What this player has taken, and the colour those pieces have. */
  captured: readonly PieceSymbol[];
  className?: string;
}

/**
 * One player: a round picture, the name, colour and strength, what they just did, and what they
 * have taken. No card and no border. The ring around the picture is the only sign of whose turn it is.
 */
export function PlayerBar({
  name,
  avatar,
  avatarClass,
  color,
  showColor,
  level,
  active,
  yourTurn,
  thinking,
  line,
  captured,
  className,
}: PlayerBarProps) {
  const { t } = useTranslation();
  const side = t(`play.side.${color}`);
  return (
    <div
      role="group"
      aria-label={name}
      aria-current={active ? 'true' : undefined}
      className={cx('flex h-(--bar-h) items-center gap-3', className)}
    >
      <span
        aria-hidden="true"
        className={cx(
          'flex size-11 shrink-0 items-center justify-center rounded-full text-2xl sm:size-[50px] sm:text-[1.65rem] short:size-9 short:text-xl',
          avatarClass,
          active && 'shadow-[0_0_0_3px_var(--color-page),0_0_0_6px_var(--color-focus)]',
        )}
      >
        {avatar}
      </span>
      {/* A bar is always --bar-h tall, which the size of the board counts on: what does not fit is cut. */}
      <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden">
        <div className="flex items-center gap-x-2 whitespace-nowrap">
          <span className="font-display min-w-0 truncate text-xl leading-tight font-extrabold text-ink">
            {name}
          </span>
          {showColor && (
            <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-surface-alt px-2 text-sm leading-6 font-bold text-ink short:hidden">
              <span aria-hidden="true">{color === 'white' ? '♔' : '♚'}</span>
              {side}
            </span>
          )}
          {level !== undefined && (
            <span className="shrink-0">
              <Dots filled={level} />
            </span>
          )}
          {/* Always in the page, so that a screen reader says "Din tur" when the pill appears. */}
          <span aria-live="polite" className="shrink-0">
            {yourTurn && (
              <span className="inline-block rounded-full bg-accent px-2.5 text-sm leading-6 font-extrabold text-on-accent">
                {t('bar.yourTurn')}
              </span>
            )}
          </span>
        </div>
        {/* Always in the page, so a screen reader that has met it hears every change. */}
        <p aria-live="polite" className="h-5 truncate text-sm leading-5 text-ink-muted">
          {thinking ? (
            <span className="inline-flex items-center gap-1">
              {t('bar.thinking')}
              <span aria-hidden="true" className="inline-flex gap-0.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{ animationDelay: `${i * 200}ms` }}
                    className="size-1 rounded-full bg-ink-muted motion-safe:animate-think-dot"
                  />
                ))}
              </span>
            </span>
          ) : (
            line && (
              <>
                <span className="sr-only">{name}: </span>
                {line}
              </>
            )
          )}
        </p>
      </div>
      <CapturedPieces
        name={name}
        pieces={captured}
        color={color === 'white' ? 'black' : 'white'}
        className="shrink-0"
      />
    </div>
  );
}
