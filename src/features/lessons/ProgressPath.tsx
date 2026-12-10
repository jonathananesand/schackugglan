import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '../../components/Button';
import { Card } from '../../components/Card';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import type { Stage } from '../../content/types';
import { Frame } from '../profiles/Frame';
import { useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { pathStages } from './path-stages';
import { useProgress } from './progress-store';
import { Stars } from './Stars';
import { nextLessonId, pathStatus, type LessonStatus } from './unlock';

const ROW =
  'flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left text-lg font-bold ' +
  'transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus';

function LessonRow({ status, next }: { status: LessonStatus; next: boolean }) {
  const { t } = useTranslation();
  return (
    <li>
      <Link
        to={`/lessons/${status.lesson.id}`}
        className={cx(
          ROW,
          next ? 'bg-primary text-on-primary' : 'bg-page text-ink hover:bg-surface-alt',
        )}
      >
        <span className="flex flex-col">
          <span>{t(status.lesson.titleKey as 'common.close')}</span>
          {next && <span className="text-sm font-extrabold text-accent">{t('path.next')}</span>}
        </span>
        <Stars earned={status.stars} className={next ? 'rounded-full bg-surface px-2 py-1' : ''} />
      </Link>
    </li>
  );
}

/**
 * `#/lessons`: the path. Each stage with its lessons and the stars the playing profile has earned.
 * A stage opens when the one before is done (see `unlock.ts`); a lesson that is open can always be
 * played again. Only the player's own stars are shown, never anyone else's.
 */
export function ProgressPath({ stages = pathStages() }: { stages?: Stage[] }) {
  const { t } = useTranslation();
  const profilesStatus = useProfiles((state) => state.status);
  const activeId = useProfiles((state) => state.activeId);
  const progressStatus = useProgress((state) => state.status);
  const progressFor = useProgress((state) => state.profileId);
  const done = useProgress((state) => state.done);
  const unsaved = useProgress((state) => state.unsaved);
  const load = useProgress((state) => state.load);
  useLoadProfiles();

  const profilesKnown = profilesStatus !== 'idle' && profilesStatus !== 'loading';
  useEffect(() => {
    if (profilesKnown) void load(activeId);
  }, [profilesKnown, activeId, load]);

  const status = useMemo(() => pathStatus(stages, done), [stages, done]);
  const next = useMemo(() => nextLessonId(status), [status]);

  if (stages.length === 0) {
    return (
      <Frame title={t('path.title')} mood="tanker">
        <Card className="flex max-w-md flex-col items-center gap-4 text-center">
          <h2 className="text-2xl text-ink">{t('path.empty.title')}</h2>
          <p className="text-lg font-bold text-ink">{t('path.empty.body')}</p>
          <Link to="/play/new" className={buttonClasses('primary', 'lg')}>
            {t('path.empty.play')}
          </Link>
        </Card>
      </Frame>
    );
  }

  if (!profilesKnown || progressStatus !== 'ready' || progressFor !== activeId) {
    return (
      <Frame title={t('path.title')} mood="tanker">
        <p role="status" className="text-xl font-bold text-ink">
          {t('path.loading')}
        </p>
      </Frame>
    );
  }

  return (
    <Frame title={t('path.title')}>
      <div className="flex w-full max-w-xl flex-col gap-4">
        {activeId === null && (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-base font-bold text-ink">{t('path.noProfile.body')}</p>
            <Link to="/profiles" className={buttonClasses('secondary', 'md')}>
              {t('path.noProfile.action')}
            </Link>
          </Card>
        )}
        {unsaved && activeId !== null && (
          <Card className="p-4">
            <p role="status" className="text-base font-bold text-ink">
              {t('path.unsaved')}
            </p>
          </Card>
        )}
        {status.map(({ stage, unlocked, lessons }) => (
          <Card key={stage.id} className="p-4 sm:p-5">
            <section aria-labelledby={`stage-${stage.id}`} className="flex flex-col gap-3">
              <h2
                id={`stage-${stage.id}`}
                className="flex items-center gap-2 text-2xl leading-tight text-ink"
              >
                {!unlocked && (
                  <>
                    <Icon name="las" className="size-6" />
                    <span className="sr-only">{t('path.lockedLabel')}: </span>
                  </>
                )}
                {t(stage.titleKey as 'common.close')}
              </h2>
              {unlocked ? (
                <ul className="flex flex-col gap-2">
                  {lessons.map((lesson) => (
                    <LessonRow
                      key={lesson.lesson.id}
                      status={lesson}
                      next={lesson.lesson.id === next}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-base font-bold text-ink-muted">{t('path.locked')}</p>
              )}
            </section>
          </Card>
        ))}
      </div>
    </Frame>
  );
}
