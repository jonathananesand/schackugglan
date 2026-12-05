import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Owl } from '../../components/Owl';
import { cx } from '../../components/cx';

export interface CoachToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

/**
 * "Ugglan hjälper mig": the one switch for the owl's help, a row on the setup screen. The whole
 * row is the switch, so there is a big thing to tap. It is a choice made before the game: nothing
 * on the play screen changes it.
 */
export function CoachToggle({ checked, onChange, className }: CoachToggleProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-hint`}
      onClick={() => onChange(!checked)}
      className={cx(
        'lip flex min-h-16 w-full items-center gap-3 rounded-2xl bg-surface px-4 py-2 text-left text-ink transition-colors hover:bg-surface-alt focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus short:landscape:min-h-12 short:landscape:py-0.5',
        className,
      )}
    >
      <Owl mood="neutral" className="size-10 short:landscape:size-9" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span id={`${id}-title`} className="font-display text-lg leading-tight font-extrabold">
          {t('setup.owlHelps.title')}
        </span>
        <span id={`${id}-hint`} className="text-sm font-bold text-ink-muted">
          {t('setup.owlHelps.hint')}
        </span>
      </span>
      {/* The state is also in the knob's position and the track's look, not in colour alone. */}
      <span
        aria-hidden="true"
        className={cx(
          'flex h-8 w-14 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors',
          checked ? 'border-switch-on bg-switch-on' : 'border-ink-muted bg-surface-alt',
        )}
      >
        <span
          className={cx(
            'size-6 rounded-full bg-surface shadow-sm transition-transform motion-reduce:transition-none',
            checked ? 'translate-x-6' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  );
}
