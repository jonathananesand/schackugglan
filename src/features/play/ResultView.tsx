import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useMediaQuery } from '../../components/useMediaQuery';
import type { StickerId } from '../stickers/sticker-ids';
import type { Ending } from './ending';
import { SIDE_PANEL } from './layout';
import { ResultPanel } from './ResultPanel';

/**
 * Where the result goes. On a wide landscape screen it is a panel beside the board. On any other
 * screen it is a bottom sheet, which can be folded down to a small bar to look at the board. Nothing
 * closes it by itself; Escape folds the sheet.
 */
export function ResultView({
  ending,
  stickers = [],
}: {
  ending: Ending;
  /** The stickers this game has just earned. */
  stickers?: readonly StickerId[];
}) {
  const { t } = useTranslation();
  const beside = useMediaQuery(SIDE_PANEL);
  const [folded, setFolded] = useState(false);
  // One burst of confetti after a win, then gone. Kept here, above the two layouts, so that
  // switching between them (a rotated tablet, a resized window) does not start it again.
  const [confetti, setConfetti] = useState(ending.kind === 'win');
  useEffect(() => {
    const done = setTimeout(() => setConfetti(false), 2600);
    return () => clearTimeout(done);
  }, []);

  useEffect(() => {
    if (beside || folded) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setFolded(true);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [beside, folded]);

  if (beside) {
    return (
      <section
        aria-label={ending.title}
        className="max-h-[calc(100dvh-2*var(--pad))] w-[460px] shrink-0 overflow-y-auto rounded-[32px] bg-surface p-8 shadow-xl"
      >
        <ResultPanel ending={ending} stickers={stickers} confetti={confetti} />
      </section>
    );
  }

  return (
    <section
      aria-label={ending.title}
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl rounded-t-[28px] bg-surface shadow-[0_-8px_32px_color-mix(in_srgb,var(--color-ink)_25%,transparent)]"
    >
      <div hidden={folded} className="max-h-[85dvh] overflow-y-auto px-5 pb-5">
        <div className="sticky top-0 z-10 flex justify-end bg-surface pt-2 pb-1">
          <Button variant="secondary" className="rounded-full!" onClick={() => setFolded(true)}>
            {t('result.showBoard')}
            <Icon name="pil-ner" className="size-5" />
          </Button>
        </div>
        <ResultPanel
          ending={ending}
          stickers={stickers}
          active={!folded}
          confetti={confetti}
          className="pt-2"
        />
      </div>
      {folded && (
        <div className="flex items-center gap-3 px-5 py-3">
          <p className="line-clamp-2 min-w-0 flex-1 font-display text-lg leading-tight font-extrabold">
            {ending.title}
          </p>
          <Button autoFocus className="shrink-0 rounded-full!" onClick={() => setFolded(false)}>
            {t('result.showResult')}
            <Icon name="pil-ner" className="size-5 rotate-180" />
          </Button>
        </div>
      )}
    </section>
  );
}
