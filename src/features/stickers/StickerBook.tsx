import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '../../components/Button';
import { Card } from '../../components/Card';
import { cx } from '../../components/cx';
import { Frame } from '../profiles/Frame';
import { useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { STICKERS, type Sticker } from './sticker-ids';
import { StickerArt } from './StickerArt';
import { useStickers } from './stickers-store';

/** The place of a sticker that is not earned yet: a plain outline in the shape of the sticker, and a question mark. */
function Outline({ sticker }: { sticker: Sticker }) {
  const { t } = useTranslation();
  return (
    <>
      <span
        aria-hidden="true"
        className={cx(
          'flex size-24 items-center justify-center border-4 border-dashed border-ink-muted font-display text-5xl font-extrabold text-ink-muted',
          sticker.kind === 'stage' ? 'rounded-3xl' : 'rounded-full',
        )}
      >
        ?
      </span>
      <span aria-hidden="true" className="text-lg font-bold text-ink-muted">
        ?
      </span>
      <span className="sr-only">{t('stickerBook.next')}</span>
    </>
  );
}

function Place({ sticker, owned }: { sticker: Sticker; owned: boolean }) {
  const { t } = useTranslation();
  return (
    <li
      data-earned={owned}
      className="flex min-h-40 flex-col items-center justify-start gap-2 rounded-xl bg-page p-3 text-center"
    >
      {owned ? (
        <>
          <StickerArt id={sticker.id} />
          <span className="text-base leading-tight font-extrabold text-ink">
            {t(`stickers.${sticker.id}.name`)}
          </span>
        </>
      ) : (
        <Outline sticker={sticker} />
      )}
    </li>
  );
}

/**
 * `#/stickers`: the sticker book of the playing profile. The earned ones in colour with their
 * name, the others as an outline with a question mark. Only the player's own stickers, never
 * anyone else's.
 */
export function StickerBook() {
  const { t } = useTranslation();
  const profilesStatus = useProfiles((state) => state.status);
  const activeId = useProfiles((state) => state.activeId);
  const status = useStickers((state) => state.status);
  const stickersFor = useStickers((state) => state.profileId);
  const owned = useStickers((state) => state.owned);
  const unsaved = useStickers((state) => state.unsaved);
  const load = useStickers((state) => state.load);
  useLoadProfiles();

  const profilesKnown = profilesStatus !== 'idle' && profilesStatus !== 'loading';
  useEffect(() => {
    if (profilesKnown) void load(activeId);
  }, [profilesKnown, activeId, load]);

  if (!profilesKnown || status !== 'ready' || stickersFor !== activeId) {
    return (
      <Frame title={t('stickerBook.title')} mood="tanker">
        <p role="status" className="text-xl font-bold text-ink">
          {t('stickerBook.loading')}
        </p>
      </Frame>
    );
  }

  const has = new Set<string>(owned);
  return (
    <Frame title={t('stickerBook.title')}>
      <div className="flex w-full max-w-xl flex-col gap-4">
        {activeId === null && (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-base font-bold text-ink">{t('stickerBook.noProfile.body')}</p>
            <Link to="/profiles" className={buttonClasses('secondary', 'md')}>
              {t('stickerBook.noProfile.action')}
            </Link>
          </Card>
        )}
        {unsaved && activeId !== null && (
          <Card className="p-4">
            <p role="status" className="text-base font-bold text-ink">
              {t('stickerBook.unsaved')}
            </p>
          </Card>
        )}
        <Card className="flex flex-col gap-3 p-4 sm:p-5">
          <p className="text-lg font-bold text-ink">
            {owned.length === 0
              ? t('stickerBook.empty')
              : t('stickerBook.count', { earned: owned.length, total: STICKERS.length })}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {STICKERS.map((sticker) => (
              <Place key={sticker.id} sticker={sticker} owned={has.has(sticker.id)} />
            ))}
          </ul>
        </Card>
      </div>
    </Frame>
  );
}
