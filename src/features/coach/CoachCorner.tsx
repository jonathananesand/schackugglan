import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { OwlMood } from '../../components/Owl';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/cx';
import { describeHintMove } from './hint-text';
import { HintButton } from './HintButton';
import { OwlBubble } from './OwlBubble';
import type { Hints } from './useHints';

export interface CoachCornerProps {
  /** The position the hints are about: tier 3 names the piece on its start square. */
  fen: string;
  /** The owl's mood for the game itself (see `owl-mood.ts`). */
  mood: OwlMood;
  /** The calm line about the game. */
  line: string;
  hints: Hints;
  /**
   * Something the owl says on its own (a speak-up, a cheer). It replaces the calm line and is read
   * out (unless `announce` is false), but gives way to a hint the child asks for. Hints are never a `notice`: they only come from `hints`.
   */
  notice?: {
    text: string;
    mood?: OwlMood;
    /**
     * Whether a screen reader is told. True when left out. False for what something else on the
     * screen already announces, such as a cheer about a capture the player bar reads out.
     */
    announce?: boolean;
    /** A "Försök igen" button next to Tips, for a question that asks the child to look again. */
    onTryAgain?: () => void;
  };
  /** The child may ask for help now. */
  available: boolean;
  className?: string;
}

/**
 * The owl, its bubble and the Tips button: everything "Ugglan hjälper mig" puts on the play screen,
 * except the marks on the board, which `Board` draws from the same `hints`. The bubble holds the
 * calm line, or the hint while there is one. The owl never says anything unasked about a move.
 */
export function CoachCorner({
  fen,
  mood,
  line,
  hints,
  notice,
  available,
  className,
}: CoachCornerProps) {
  const { t } = useTranslation();
  const { hint, asking, failed } = hints;
  const tips = useRef<HTMLButtonElement>(null);

  let message: string | undefined = notice?.announce === false ? undefined : notice?.text;
  const quiet = notice?.announce === false && !hint && !failed ? notice.text : undefined;
  if (failed) message = t('coach.line.hintFailed');
  else if (hint) {
    message = t(hint.messageKey);
    if (hint.move) message += ` ${describeHintMove(t, fen, hint.move)}`;
  }

  return (
    <aside
      aria-label={t('owl.neutral')}
      className={cx(
        'flex w-full max-w-lg flex-col gap-2 landscape:w-60 landscape:shrink-0',
        className,
      )}
    >
      <OwlBubble
        mood={asking ? 'tanker' : (!hint && !failed && notice?.mood) || mood}
        line={asking ? t('coach.line.hintThinking') : line}
        message={asking ? undefined : message}
        quiet={asking ? undefined : quiet}
      />
      <div className="flex flex-wrap gap-2">
        <HintButton
          ref={tips}
          tier={hints.tier}
          available={available}
          busy={asking}
          onAsk={hints.ask}
        />
        {!hint && !failed && !asking && notice?.onTryAgain && (
          <Button
            variant="secondary"
            className="px-3! whitespace-nowrap"
            onClick={notice.onTryAgain}
          >
            {t('common.retry')}
          </Button>
        )}
        {(hint || failed) && (
          <Button
            variant="secondary"
            className="px-3! whitespace-nowrap"
            onClick={() => {
              hints.dismiss();
              // The button that was pressed is going away: the focus goes back to Tips.
              tips.current?.focus();
            }}
          >
            <Icon name="stang" className="size-5" />
            {t('common.close')}
          </Button>
        )}
      </div>
    </aside>
  );
}
