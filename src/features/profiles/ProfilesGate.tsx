import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Frame } from './Frame';
import { useProfiles } from './profiles-store';
import { useLoadProfiles } from './useLoadProfiles';

/**
 * Shows `children` once the profiles are read. Until then, or when they cannot be read, it shows
 * what is going on: waiting, "nothing is saved here but you can still play", or a retry.
 */
export function ProfilesGate({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const status = useProfiles((state) => state.status);
  const error = useProfiles((state) => state.error);
  const load = useProfiles((state) => state.load);

  useLoadProfiles();

  if (status === 'ready') return <>{children}</>;

  if (status === 'unavailable') {
    return (
      <Frame title={title} mood="tanker">
        <Card className="flex max-w-md flex-col items-center gap-4 text-center">
          <h2 className="text-2xl text-ink">{t('profiles.unavailable.title')}</h2>
          <p className="text-lg font-bold text-ink">{t('profiles.unavailable.body')}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => void load()}>
              {t('common.retry')}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => void navigate('/play/new')}>
              {t('profiles.unavailable.play')}
            </Button>
          </div>
        </Card>
      </Frame>
    );
  }

  if (status === 'error') {
    return (
      <Frame title={title} mood="oj">
        <Card className="flex max-w-md flex-col items-center gap-4 text-center">
          <h2 className="text-2xl text-ink">{t('profiles.error.title')}</h2>
          <p role="alert" className="text-lg font-bold text-ink">
            {error === 'blocked' ? t('profiles.error.blocked') : t('profiles.error.other')}
          </p>
          <Button size="lg" onClick={() => void load()}>
            {t('common.retry')}
          </Button>
        </Card>
      </Frame>
    );
  }

  return (
    <Frame title={title} mood="tanker">
      <p role="status" className="text-xl font-bold text-ink">
        {t('profiles.loading')}
      </p>
    </Frame>
  );
}
