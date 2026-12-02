import type { Language } from '../i18n';
import en from '../assets/brand/flags/en.svg?raw';
import sv from '../assets/brand/flags/sv.svg?raw';
import { cx } from './cx';

// Kept in the repo and inlined, so nothing is fetched. The flags are SVG files, not code, because
// their colours are not part of the app's palette (tokens.test keeps raw colours out of the code).
const FLAGS: Record<Language, string> = { sv: sv.trim(), en: en.trim() };

/** A small rounded flag. Decorative: the language is always named in words beside it. */
export function Flag({ language, className }: { language: Language; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-flag={language}
      className={cx(
        'inline-flex h-[22px] w-8 shrink-0 overflow-hidden rounded-[4px] [&>svg]:size-full',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: FLAGS[language] }}
    />
  );
}
