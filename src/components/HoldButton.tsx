import { useRef, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from './cx';
import { HOLD_MS, useHold } from './useHold';

const isHoldKey = (event: KeyboardEvent) => event.key === ' ' || event.key === 'Enter';

/**
 * A button that does its thing only when it is held down for three seconds: a finger, a mouse
 * button, or Space or Enter. A tap, or a key let go of early, does nothing. For what a child
 * should not do by accident (deleting a player, the parent area).
 *
 * The progress is a bar that fills over the time and, as words, the seconds left, so it never
 * rests on colour alone. For someone who asks for less motion the bar jumps once a second
 * instead of sliding.
 */
export function HoldButton({
  children,
  onComplete,
  durationMs = HOLD_MS,
  className,
  ref,
}: {
  /** What the button does, as a short name ("Ta bort Astrid"). */
  children: ReactNode;
  onComplete: () => void;
  durationMs?: number;
  className?: string;
  /** For giving focus back to the button after a question that it opened. */
  ref?: Ref<HTMLButtonElement>;
}) {
  const { t } = useTranslation();
  const { holding, secondsLeft, totalSeconds, start, cancel } = useHold({ onComplete, durationMs });
  // Safari takes focus away from a button that is pressed with a mouse (it does not focus buttons
  // on a click), which would end a hold that had only just begun. Losing focus ends a hold that a
  // key began, and a hold by pointer ends when the pointer does.
  const byPointer = useRef(false);
  const release = () => {
    byPointer.current = false;
    cancel();
  };
  const stepped = `${((totalSeconds - secondsLeft + 1) / totalSeconds) * 100}%`;

  return (
    <button
      ref={ref}
      type="button"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        byPointer.current = true;
        start();
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={() => {
        if (!byPointer.current) cancel();
      }}
      onKeyDown={(event) => {
        if (!isHoldKey(event)) return;
        // Not a press: Enter would click at once, and Space on release.
        event.preventDefault();
        if (event.repeat) return;
        // A pointer that let go over a question that covered the button never said so.
        byPointer.current = false;
        start();
      }}
      onKeyUp={(event) => {
        if (!isHoldKey(event)) return;
        event.preventDefault();
        cancel();
      }}
      onContextMenu={(event) => event.preventDefault()}
      className={cx(
        'relative flex min-h-14 touch-none flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-border bg-surface px-5 pt-2 pb-3.5 text-ink select-none [-webkit-touch-callout:none] hover:bg-surface-alt',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus',
        className,
      )}
    >
      <span className="text-lg leading-tight font-bold">{children}</span>{' '}
      {/* Part of the name on purpose: the words on the button are what a voice user says. */}
      <span className="text-sm leading-tight font-bold text-ink-muted">
        {holding
          ? t('common.hold.holding', { seconds: secondsLeft })
          : t('common.hold.hint', { seconds: totalSeconds })}
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2 bg-ink/15">
        {/* Slides while holding. Gone for those who asked for less motion. */}
        <span
          className="block h-full bg-ink motion-reduce:hidden"
          style={{
            width: holding ? '100%' : '0%',
            transition: holding ? `width ${durationMs}ms linear` : 'none',
          }}
        />
        {/* The same, in steps, for those who did. */}
        <span
          className="block h-full bg-ink motion-safe:hidden"
          style={{ width: holding ? stepped : '0%' }}
        />
      </span>
    </button>
  );
}
