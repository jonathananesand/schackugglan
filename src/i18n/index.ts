import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import sv from './sv.json';

export const LANGUAGES = ['sv', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

void i18n.use(initReactI18next).init({
  resources: { sv: { translation: sv }, en: { translation: en } },
  lng: 'sv',
  fallbackLng: 'sv',
  supportedLngs: LANGUAGES,
  interpolation: { escapeValue: false },
  initAsync: false,
  react: { useSuspense: false },
  // A missing key is a bug. Report it loudly (the types catch most at compile time).
  saveMissing: true,
  missingKeyHandler: (_languages, _namespace, key) => {
    console.error(`Missing i18n key: ${key}`);
  },
});

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

export default i18n;
