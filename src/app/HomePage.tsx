import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '../components/Button';
import { Card } from '../components/Card';
import { LanguageSwitch } from './LanguageSwitch';

export function HomePage() {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-4xl font-extrabold">{t('app.name')}</h1>
      <p className="text-xl text-ink-muted">{t('app.tagline')}</p>
      <Link to="/play" className={buttonClasses('primary', 'lg')}>
        {t('play.title')}
      </Link>
      <LanguageSwitch />
    </Card>
  );
}
