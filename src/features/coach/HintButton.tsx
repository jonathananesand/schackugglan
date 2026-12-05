import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import type { HintTier } from './hints';

export interface HintButtonProps {
  /** How far the child has asked already: 0 is nothing yet. */
  tier: 0 | HintTier;
  /** Help can be asked for now. False while the computer plays and after the game. */
  available: boolean;
  /** A tier 3 answer is on its way. */
  busy: boolean;
  onAsk: () => void;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * "Tips": one more tier each time it is pressed. When there is nothing more to ask for it says so
 * with `aria-disabled` and not `disabled`, so that the focus stays where the child put it.
 */
export function HintButton({ tier, available, busy, onAsk, ref }: HintButtonProps) {
  const { t } = useTranslation();
  const spent = busy || tier === 3;
  return (
    <Button
      ref={ref}
      disabled={!available}
      aria-disabled={available && spent ? true : undefined}
      onClick={() => !spent && onAsk()}
      className="grow px-3! whitespace-nowrap aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
    >
      <Icon name="tips" className="size-5" />
      {tier === 0 ? t('coach.tips.button') : t('coach.tips.more')}
    </Button>
  );
}
