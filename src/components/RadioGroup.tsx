import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';

export interface RadioOption<T> {
  value: T;
  /** The accessible name, when it is not just the visible text. */
  label?: string;
  /** Classes for the radio, given whether it is the chosen one. */
  className: (checked: boolean) => string;
  children: ReactNode;
}

interface RadioGroupProps<T> {
  /** The name of the group, for screen readers. */
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly RadioOption<T>[];
  className?: string;
}

/**
 * A group of big buttons where exactly one is chosen, as the ARIA radio pattern has it: only the
 * chosen one is a Tab stop, and the arrow keys move the choice and the focus, wrapping round.
 */
export function RadioGroup<T extends string | number>({
  label,
  value,
  onChange,
  options,
  className,
}: RadioGroupProps<T>) {
  const radios = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent) {
    // Alt+Left is the browser's Back, and the like: not ours.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const current = options.findIndex((option) => option.value === value);
    const next = (current + step + options.length) % options.length;
    onChange(options[next]!.value);
    radios.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={className}>
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              radios.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.label}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus',
              option.className(checked),
            )}
          >
            {option.children}
          </button>
        );
      })}
    </div>
  );
}
