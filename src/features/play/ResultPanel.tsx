import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { NewStickers } from '../stickers/NewStickers';
import type { StickerId } from '../stickers/sticker-ids';
import { Dots } from './Dots';
import type { Ending } from './ending';
import { canTakeBack, useGame } from './game-store';
import { ANIMALS } from './opponents';
import { ResultArt } from './ResultArt';
import { TakeBackButton } from './TakeBackButton';

/** The way a game ended, what to learn from it and what to do next. Placed by `ResultView`. */
export function ResultPanel({
  ending,
  stickers = [],
  active = true,
  confetti = false,
  className,
}: {
  ending: Ending;
  /** The stickers this game has just earned, told under the result. */
  stickers?: readonly StickerId[];
  /** Whether the win is still being celebrated. Kept by the parent so moving the panel does not restart it. */
  confetti?: boolean;
  /** False while the panel is out of sight: it takes the focus each time it comes back. */
  active?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const opponent = useGame((state) => state.opponent);
  const newGame = useGame((state) => state.newGame);
  const owlHelps = useGame((state) => state.owlHelps);
  const takeBack = useGame((state) => state.takeBack);
  const undoable = useGame(canTakeBack);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (active) title.current?.focus();
  }, [active]);

  const suggested = ending.suggestion
    ? ANIMALS.find((animal) => animal.id === ending.suggestion?.level)
    : undefined;

  return (
    <div className={cx('flex flex-col items-center gap-4 text-center', className)}>
      <ResultArt kind={ending.kind} animal={ending.animal} confetti={confetti} />
      <h1
        ref={title}
        tabIndex={-1}
        className="text-[27px] leading-tight outline-none side-panel:text-[42px]"
      >
        {ending.title}
      </h1>
      <p className="text-lg text-ink-muted">{ending.line}</p>
      <NewStickers ids={stickers} />

      {ending.tip && (
        <div
          data-testid="tip"
          className="flex w-full items-start gap-3 rounded-2xl bg-page p-4 text-left"
        >
          <Icon name="tips" className="mt-0.5 size-6" />
          <p>{ending.tip}</p>
        </div>
      )}

      <Button
        size="lg"
        className="w-full rounded-full! py-4"
        onClick={() => newGame(opponent, { owlHelps })}
      >
        {t('result.playAgain')}
      </Button>

      {ending.suggestion && suggested && (
        <Link
          to="/play/new"
          state={{ opponent: suggested.id }}
          className="lip flex min-h-16 w-full items-center gap-3 rounded-[22px] bg-surface-alt p-3 text-left transition-colors hover:bg-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-2xl leading-none"
          >
            {suggested.emoji}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-bold">{ending.suggestion.text}</span>
            <Dots filled={suggested.id} />
          </span>
          <Icon name="tillbaka" className="size-6 rotate-180" />
        </Link>
      )}

      {/* Quiet actions side by side, under the one that matters: Ångra undoes the game's last move, the link leaves. */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <TakeBackButton available={undoable} onClick={takeBack} className="rounded-full!" />
        <Link
          to="/play/new"
          className="inline-flex min-h-12 items-center justify-center rounded-full px-4 font-bold text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {t('result.change')}
        </Link>
      </div>
    </div>
  );
}
