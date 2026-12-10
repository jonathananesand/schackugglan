import { useTranslation } from 'react-i18next';
import type { StickerId } from './sticker-ids';
import { StickerArt } from './StickerArt';

/**
 * A short line for the stickers a game has just earned, small enough to sit under the result
 * without pushing it out of sight: the picture, "Nytt klistermärke!" and the name. The box is
 * always there (and empty until something is earned) so that a screen reader announces it when
 * the stickers arrive a moment after the end screen. The pop is only under `motion-safe`.
 */
export function NewStickers({ ids }: { ids: readonly StickerId[] }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      data-testid="new-stickers"
      className="flex w-full flex-col gap-2 empty:hidden"
    >
      {ids.map((id) => (
        <div key={id} className="flex items-center gap-3 rounded-2xl bg-page p-2 pr-4 text-left">
          <StickerArt id={id} className="size-14 motion-safe:animate-sticker-pop" />
          <p className="flex min-w-0 flex-col leading-tight">
            <span className="text-sm font-bold text-ink-muted">{t('stickerBook.earned.new')}</span>
            <span className="text-lg font-extrabold text-ink">{t(`stickers.${id}.name`)}</span>
          </p>
        </div>
      ))}
    </div>
  );
}
