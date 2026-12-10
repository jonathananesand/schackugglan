import { useTranslation } from 'react-i18next';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { MAX_STARS } from './unlock';

const STAR =
  'M12 3.2L14.7 8.9L20.9 9.6L16.3 13.8L17.6 19.9L12 16.8L6.4 19.9L7.7 13.8L3.1 9.6L9.3 8.9Z';

/**
 * The stars of a lesson, three places. `earned` is a number of stars, or null for a lesson that
 * is not done yet, which shows three empty places and no text for a screen reader (the lesson's
 * name is enough). A lesson done without stars (skipped by the placement check) says "Klar".
 */
export function Stars({ earned, className }: { earned: number | null; className?: string }) {
  const { t } = useTranslation();
  if (earned === 0) {
    return (
      <span className={cx('inline-flex items-center gap-1 font-bold text-ink', className)}>
        <Icon name="bock" className="size-6" />
        {t('path.doneNoStars')}
      </span>
    );
  }
  return (
    <span
      {...(earned === null
        ? { 'aria-hidden': true }
        : { role: 'img', 'aria-label': t('path.stars', { earned, max: MAX_STARS }) })}
      className={cx('inline-flex gap-0.5', className)}
    >
      {Array.from({ length: MAX_STARS }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          aria-hidden="true"
          data-earned={earned !== null && i < earned}
          className={cx(
            'size-7 stroke-ink stroke-[1.75]',
            earned !== null && i < earned ? 'fill-accent' : 'fill-none opacity-40',
          )}
          strokeLinejoin="round"
        >
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}
