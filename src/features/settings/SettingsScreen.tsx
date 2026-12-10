import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LanguageMenu } from '../../app/LanguageMenu';
import { Button, buttonClasses } from '../../components/Button';
import { Card } from '../../components/Card';
import { Frame } from '../profiles/Frame';
import { activeProfile, useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { BackupSection } from './BackupSection';
import { ResetStarsSection } from './ResetStarsSection';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Card className="p-4 sm:p-5">
      <section aria-labelledby={id} className="flex flex-col gap-3">
        <h2 id={id} className="text-2xl leading-tight text-ink">
          {title}
        </h2>
        {children}
      </section>
    </Card>
  );
}

/** What the reset section shows: waiting, nothing to reset, or the reset itself. */
function Reset() {
  const { t } = useTranslation();
  const status = useProfiles((state) => state.status);
  const error = useProfiles((state) => state.error);
  const load = useProfiles((state) => state.load);
  const active = useProfiles(activeProfile);

  if (status === 'idle' || status === 'loading') {
    return (
      <p role="status" className="text-lg font-bold text-ink">
        {t('settings.loading')}
      </p>
    );
  }
  if (status === 'unavailable') {
    return <p className="text-base font-bold text-ink">{t('settings.reset.unavailable')}</p>;
  }
  if (status === 'error') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="alert" className="text-base font-bold text-ink">
          {error === 'blocked' ? t('profiles.error.blocked') : t('profiles.error.other')}
        </p>
        <Button variant="secondary" onClick={() => void load()}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }
  if (!active) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-bold text-ink">{t('settings.reset.noProfile.body')}</p>
        <Link to="/profiles" className={buttonClasses('secondary', 'md')}>
          {t('settings.reset.noProfile.action')}
        </Link>
      </div>
    );
  }
  // Keyed by the player, so the answer "Klart" is never shown for someone else.
  return <ResetStarsSection key={active.id} id={active.id} name={active.name} />;
}

/**
 * `#/settings`: a plain screen for the language, for starting over with the stars and for the
 * backup (saving everything as a file, and getting it back). There is
 * no parent gate (a decision of 2026-12-10): what could do harm is behind the three second hold.
 */
export function SettingsScreen() {
  const { t } = useTranslation();
  useLoadProfiles();

  return (
    <Frame title={t('settings.title')}>
      <div className="flex w-full max-w-xl flex-col gap-4">
        <Section title={t('settings.language.title')}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-base font-bold text-ink">{t('settings.language.body')}</p>
            <LanguageMenu />
          </div>
        </Section>
        <Section title={t('settings.reset.title')}>
          <Reset />
        </Section>
        <Section title={t('backup.title')}>
          <BackupSection />
        </Section>
      </div>
    </Frame>
  );
}
