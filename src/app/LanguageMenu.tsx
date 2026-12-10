import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Flag } from '../components/Flag';
import { Icon } from '../components/Icon';
import { LANGUAGES, type Language } from '../i18n';

/**
 * The language button of the settings screen: the current flag and a chevron, opening a small menu
 * with one row per language. Built by hand (a menu of radio rows, as in the ARIA menu pattern)
 * rather than with a library, because it is two rows.
 */
export function LanguageMenu() {
  const { t, i18n } = useTranslation();
  const current = (i18n.resolvedLanguage ?? 'sv') as Language;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);

  // Opening puts focus on the current language, so one arrow key reaches the other.
  useEffect(() => {
    if (open) rows.current[LANGUAGES.indexOf(current)]?.focus();
    // Only when the menu opens: a change of language closes it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // While open: a press anywhere else closes it, and so does Escape wherever focus has got to
  // (a click on the menu's padding can leave it on the page). After an outside press the browser
  // still moves focus itself, so the button gets it back a moment later, unless the press landed
  // on something that takes focus itself.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Element;
      if (root.current?.contains(target)) return;
      setOpen(false);
      if (!target.closest('a, button, input, select, textarea, [tabindex]')) {
        setTimeout(() => button.current?.focus());
      }
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function choose(language: Language) {
    void i18n.changeLanguage(language);
    close();
  }

  function onMenuKeyDown(event: KeyboardEvent) {
    const focused = rows.current.findIndex((row) => row === document.activeElement);
    const last = LANGUAGES.length - 1;
    const move = (to: number) => {
      event.preventDefault();
      rows.current[to]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        move(focused >= last ? 0 : focused + 1);
        break;
      case 'ArrowUp':
        move(focused <= 0 ? last : focused - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(last);
        break;
      case 'Tab':
        // Leave the menu and let Tab carry on from the button.
        close();
        break;
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t('language.label', { name: t(`language.${current}`) })}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex min-h-12 min-w-12 items-center justify-center gap-1.5 rounded-full px-3 text-ink transition-colors hover:bg-ink/8 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Flag language={current} />
        <Icon name="pil-ner" className="size-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('language.menu')}
          tabIndex={-1}
          onKeyDown={onMenuKeyDown}
          className="absolute top-full right-0 z-20 mt-2 min-w-48 focus:outline-none rounded-lg bg-surface p-1.5 shadow-[0_6px_0_color-mix(in_srgb,var(--color-ink)_20%,transparent)]"
        >
          {LANGUAGES.map((language, index) => (
            <button
              key={language}
              ref={(element) => {
                rows.current[index] = element;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={language === current}
              tabIndex={-1}
              onClick={() => choose(language)}
              className="flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left text-lg font-bold text-ink hover:bg-page focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-focus"
            >
              <Flag language={language} />
              <span className="flex-1">{t(`language.${language}`)}</span>
              {language === current && <Icon name="bock" className="size-5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
