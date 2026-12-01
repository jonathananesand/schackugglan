import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { LANGUAGES } from '../i18n';

// Temporary home. Moves into the Parent area in T10.
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('language.label')} className="flex gap-3">
      {LANGUAGES.map((language) => (
        <Button
          key={language}
          variant={i18n.resolvedLanguage === language ? 'primary' : 'secondary'}
          aria-pressed={i18n.resolvedLanguage === language}
          onClick={() => void i18n.changeLanguage(language)}
        >
          {t(`language.${language}`)}
        </Button>
      ))}
    </div>
  );
}
