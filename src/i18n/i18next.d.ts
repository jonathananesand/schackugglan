import type sv from './sv.json';

// Makes t('some.key') a compile error when the key does not exist in sv.json.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof sv };
  }
}
