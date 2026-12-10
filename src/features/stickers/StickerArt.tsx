import { cx } from '../../components/cx';
import { STICKER_ART } from '../../assets/stickers';
import type { StickerId } from './sticker-ids';

/**
 * The picture of one sticker, in colour. Decorative (the art has no text of its own), so show the
 * name (`stickers.<id>.name`) beside it. Give it a size, for example `size-24`.
 */
export function StickerArt({ id, className }: { id: StickerId; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-sticker={id}
      className={cx('inline-flex shrink-0 [&>svg]:size-full', className ?? 'size-24')}
      dangerouslySetInnerHTML={{ __html: STICKER_ART[id] }}
    />
  );
}
