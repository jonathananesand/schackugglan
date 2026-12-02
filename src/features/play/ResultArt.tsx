import type { ReactNode } from 'react';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import type { Ending } from './ending';
import { ANIMALS } from './opponents';

const CONFETTI = ['bg-accent', 'bg-ribbon-red', 'bg-ribbon-blue', 'bg-primary'];
const PIECES = 20;

/** One burst from the medal: each piece flies out at its own angle and falls a little. Once, 2.5 s. */
function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * 2 * Math.PI;
        const reach = 110 + (i % 3) * 30;
        return (
          <span
            key={i}
            className={cx(
              'absolute top-1/2 left-1/2 h-3 w-2 rounded-xs opacity-0 motion-safe:animate-confetti',
              CONFETTI[i % CONFETTI.length],
            )}
            style={
              {
                '--dx': `${Math.round(Math.cos(angle) * reach)}px`,
                '--dy': `${Math.round(Math.sin(angle) * reach) + 50}px`,
                '--turn': `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/** The two red and blue bands the medal hangs from. */
function Ribbon() {
  return (
    <svg
      viewBox="0 0 64 40"
      preserveAspectRatio="none"
      className="-mb-4 h-14 w-20"
      aria-hidden="true"
    >
      <path d="M10 0H30L38 40H20Z" className="fill-ribbon-red" />
      <path d="M54 0H34L26 40H44Z" className="fill-ribbon-blue" />
    </svg>
  );
}

/** The person or animal in a round frame. A game for two has no animal: the figure stands in. */
function Face({ animal, className }: { animal: Ending['animal']; className: string }): ReactNode {
  const emoji = ANIMALS.find((a) => a.id === animal)?.emoji;
  return (
    <span
      className={cx(
        'relative inline-flex size-24 items-center justify-center rounded-full text-5xl leading-none sm:size-32 sm:text-6xl',
        className,
      )}
    >
      {emoji ?? <Icon name="figur" className="size-16" />}
    </span>
  );
}

/**
 * The picture above the title. Decoration only: the title says it all, so none of it is read out.
 * A win is a gold medal on a ribbon (with confetti while `confetti` is set), a loss the animal
 * with a small trophy, and a draw both players with an equals sign between them.
 */
export function ResultArt({
  kind,
  animal,
  confetti,
}: Pick<Ending, 'kind' | 'animal'> & { confetti: boolean }) {
  return (
    <div data-testid="result-art" aria-hidden="true" className="relative flex justify-center">
      {kind === 'win' && (
        <div className="relative flex flex-col items-center">
          <Ribbon />
          <Face animal={animal} className="border-[6px] border-accent-deep bg-accent text-ink" />
          {confetti && <Confetti />}
        </div>
      )}
      {kind === 'loss' && (
        <div className="relative">
          <Face animal={animal} className="bg-surface-alt text-ink" />
          <span className="absolute right-0 bottom-0 grid size-10 place-items-center rounded-full bg-primary text-accent sm:size-12">
            <Icon name="pokal" className="size-7" />
          </span>
        </div>
      )}
      {kind === 'draw' && (
        <div className="flex items-center gap-3">
          <span className="inline-flex size-20 items-center justify-center rounded-full bg-accent text-ink sm:size-24">
            <Icon name="figur" className="size-10 sm:size-12" />
          </span>
          <span className="font-display text-6xl leading-none text-ink">=</span>
          <Face
            animal={animal}
            className="size-20! bg-surface-alt text-4xl! text-ink sm:size-24!"
          />
        </div>
      )}
    </div>
  );
}
