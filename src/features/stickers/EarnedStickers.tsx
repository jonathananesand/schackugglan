import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '../../components/Button';
import type { StickerId } from './sticker-ids';
import { StickerArt } from './StickerArt';

/**
 * The earning moment: the stickers a child has just got, in colour, with their names. The box is
 * always there (and empty until something is earned) so that a screen reader announces it when
 * the stickers arrive a moment after the end screen. The pop is only under `motion-safe`.
 */
export function EarnedStickers({ ids }: { ids: readonly StickerId[] }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex w-full max-w-sm flex-col items-center gap-3 empty:hidden">
      {ids.length > 0 && (
        <>
          <h2 className="font-display text-2xl font-extrabold">
            {t('stickerBook.earned.title', { count: ids.length })}
          </h2>
          <ul className="flex flex-wrap justify-center gap-4">
            {ids.map((id) => (
              <li key={id} className="flex w-28 flex-col items-center gap-1">
                <StickerArt id={id} className="size-24 motion-safe:animate-sticker-pop" />
                <span className="text-base leading-tight font-extrabold">
                  {t(`stickers.${id}.name`)}
                </span>
              </li>
            ))}
          </ul>
          <Link to="/stickers" className={buttonClasses('secondary', 'md')}>
            {t('stickerBook.earned.see')}
          </Link>
        </>
      )}
    </div>
  );
}
