import { useTranslation } from 'react-i18next';
import { cx } from './cx';
import { Owl } from './Owl';

/**
 * The small lockup: the owl beside the word "Schackugglan", for pages that are not the start
 * screen (the start screen builds its own big version). The word is always visible, so the owl is
 * decorative and a screen reader hears the name once.
 */
export function BrandMark({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <Owl mood="neutral" className="size-12" />
      <span className="font-display text-2xl font-extrabold text-ink">{t('app.name')}</span>
    </div>
  );
}
