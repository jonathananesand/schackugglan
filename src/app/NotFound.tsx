import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BrandMark } from '../components/BrandMark';
import { Card } from '../components/Card';

export function NotFound() {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col items-center gap-4 text-center">
      <BrandMark />
      <h1 className="text-3xl font-extrabold">{t('errors.notFound.title')}</h1>
      <p className="text-ink-muted">{t('errors.notFound.body')}</p>
      <Link
        to="/"
        className="inline-flex min-h-12 items-center rounded-lg bg-primary px-5 py-2 font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {t('errors.notFound.home')}
      </Link>
    </Card>
  );
}
