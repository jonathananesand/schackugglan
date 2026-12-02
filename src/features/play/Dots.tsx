import { LEVELS } from '../../engine/levels';
import { cx } from '../../components/cx';

/**
 * How strong an animal is: five dots, filled up to its level, so the order shows without reading.
 * Hidden from screen readers, which hear the level in the name of the control instead.
 */
export function Dots({ filled, onDark }: { filled: number; onDark?: boolean }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {LEVELS.map(({ id }) => {
        const on = id <= filled;
        return (
          <span
            key={id}
            data-filled={on}
            className={cx(
              'size-3 rounded-full border-2',
              onDark
                ? on
                  ? 'border-accent bg-accent'
                  : 'border-on-primary'
                : on
                  ? 'border-ink bg-ink'
                  : 'border-ink',
            )}
          />
        );
      })}
    </span>
  );
}
