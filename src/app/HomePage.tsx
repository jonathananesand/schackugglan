import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '../components/Button';
import { Icon } from '../components/Icon';
import { Owl } from '../components/Owl';
import { LanguageSwitch } from './LanguageSwitch';

/** Sunny and loud on purpose: a big owl, a big title and one big button. Chosen by the kids at B2. */
export function HomePage() {
  const { t } = useTranslation();
  return (
    <main className="brand-checker flex min-h-dvh bg-accent">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-6 p-6 landscape:flex-row landscape:gap-12">
        <Owl
          mood="glad"
          className="size-52 landscape:size-56 landscape:[@media(min-height:560px)]:size-72"
        />
        <div className="flex flex-col items-center gap-5 text-center landscape:items-start landscape:text-left">
          <h1 className="text-5xl text-ink sm:text-7xl">{t('app.name')}</h1>
          <p className="text-2xl font-bold text-ink">{t('app.tagline')}</p>
          <Link to="/play" className={buttonClasses('primary', 'xl')}>
            <Icon name="spela" className="size-9" />
            {t('play.title')}
          </Link>
          <LanguageSwitch />
        </div>
      </div>
    </main>
  );
}
