import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cx } from '../components/cx';
import { Icon, type IconName } from '../components/Icon';
import { ICON_BUTTON_CLASS } from '../components/iconButtonClass';
import { Owl } from '../components/Owl';
import { ProfileChip } from '../features/profiles/ProfileChip';
import { FEATURES, type Features } from './features';

interface HubCardProps {
  to: string;
  icon: IconName;
  title: string;
  line: string;
  /** The one dark card: the thing most visits are for. */
  primary?: boolean;
}

/** A big link to one area of the app. A row on a phone, a tall card on wider screens. */
function HubCard({ to, icon, title, line, primary }: HubCardProps) {
  return (
    <Link
      to={to}
      className={cx(
        'flex h-24 w-full items-center gap-4 rounded-2xl px-4 transition-transform',
        'sm:h-[210px] sm:w-[324px] sm:flex-col sm:items-start sm:justify-start sm:gap-3 sm:p-7',
        'shadow-[0_5px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0',
        'focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-focus',
        primary ? 'bg-primary text-on-primary' : 'bg-surface text-ink',
      )}
    >
      <span
        className={cx(
          'flex size-14 shrink-0 items-center justify-center rounded-full sm:size-16',
          primary ? 'bg-accent text-on-accent' : 'bg-page text-ink',
        )}
      >
        <Icon name={icon} className="size-7 sm:size-8" />
      </span>
      <span className="flex flex-col sm:gap-1">
        <span className="font-display text-2xl leading-tight font-extrabold sm:text-[2rem]">
          {title}
        </span>
        <span
          className={cx(
            'text-base leading-snug font-bold sm:text-lg',
            primary ? 'text-surface-alt' : 'text-ink-muted',
          )}
        >
          {line}
        </span>
      </span>
    </Link>
  );
}

/**
 * The start screen: the owl and the name, then a card for each area of the app. Sunny and loud
 * on purpose (chosen by the kids at B2). Areas that are not built yet are left out, not greyed.
 * The settings are a cog in the top right, not a card: they are for the grown-ups.
 */
export function HomePage({ features = FEATURES }: { features?: Features }) {
  const { t } = useTranslation();
  return (
    <main className="brand-checker relative flex min-h-dvh flex-col items-center justify-center gap-8 bg-accent p-6 sm:gap-14 short:gap-4 short:p-4">
      <div className="absolute top-2 left-3 z-10 sm:top-4 sm:left-6">
        <ProfileChip />
      </div>
      {features.settings && (
        <div className="absolute top-2 right-3 z-10 sm:top-4 sm:right-6">
          <Link to="/settings" aria-label={t('settings.title')} className={ICON_BUTTON_CLASS}>
            <Icon name="kugghjul" className="size-7" />
          </Link>
        </div>
      )}

      <div className="flex flex-col items-center gap-3 text-center lg:flex-row lg:gap-14 lg:text-left short:flex-row short:gap-6 short:text-left">
        <Owl mood="glad" className="size-[150px] sm:size-[180px] lg:size-[220px] short:size-24" />
        <div className="flex flex-col gap-1 sm:gap-3">
          <h1 className="text-[2.75rem] leading-none text-ink sm:text-[4rem] lg:text-[6rem] short:text-[2.5rem]">
            {t('app.name')}
          </h1>
          <p className="text-lg font-bold text-ink sm:text-2xl short:text-lg">{t('app.tagline')}</p>
        </div>
      </div>

      <nav className="flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center sm:gap-6">
        <HubCard
          primary
          to="/play/new"
          icon="spela"
          title={t('hub.play.title')}
          line={t('hub.play.line')}
        />
        {features.lessons && (
          <HubCard
            to="/lessons"
            icon="lektioner"
            title={t('hub.lessons.title')}
            line={t('hub.lessons.line')}
          />
        )}
        {features.stickers && (
          <HubCard
            to="/stickers"
            icon="pokal"
            title={t('stickerBook.hub.title')}
            line={t('stickerBook.hub.line')}
          />
        )}
        {features.puzzles && (
          <HubCard
            to="/puzzles"
            icon="pussel"
            title={t('hub.puzzles.title')}
            line={t('hub.puzzles.line')}
          />
        )}
      </nav>
    </main>
  );
}
