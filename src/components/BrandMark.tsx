import type { ElementType } from 'react';
import { useTranslation } from 'react-i18next';
import logoMark from '../assets/brand/logo-mark.svg';
import { cx } from './cx';

type BrandMarkProps = {
  /** `hero` is the stacked start-screen lockup, `compact` the small one beside a page title. */
  size?: 'hero' | 'compact';
  /** The element holding the word. Use `h1` where the lockup is the page title. */
  as?: ElementType;
  className?: string;
};

const sizes = {
  hero: { box: 'flex-col gap-2', owl: 'size-40 sm:size-52', word: 'text-4xl' },
  compact: { box: 'flex-row gap-3', owl: 'size-12', word: 'text-2xl' },
};

/**
 * The owl next to the word "Schackugglan". The word is always visible, so the owl is decorative
 * (empty alt) and a screen reader hears the name once.
 */
export function BrandMark({ size = 'compact', as: Word = 'span', className }: BrandMarkProps) {
  const { t } = useTranslation();
  const look = sizes[size];
  return (
    <div className={cx('flex items-center', look.box, className)}>
      <img
        src={logoMark}
        alt=""
        data-testid="brand-owl"
        width={256}
        height={256}
        className={look.owl}
      />
      <Word className={cx('font-display font-extrabold text-ink', look.word)}>{t('app.name')}</Word>
    </div>
  );
}
