import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';

export interface TakeBackButtonProps {
  /** There is a move to take back. */
  available: boolean;
  onClick: () => void;
  className?: string;
}

/**
 * "Ångra": always on the play screen, whatever "Ugglan hjälper mig" says, and as often as the
 * child likes. When there is nothing to take back it says so with `aria-disabled` and not
 * `disabled`, so the focus stays where the child put it.
 */
export function TakeBackButton({ available, onClick, className }: TakeBackButtonProps) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      aria-disabled={available ? undefined : true}
      onClick={() => available && onClick()}
      className={cx('px-4! aria-disabled:cursor-not-allowed aria-disabled:opacity-50', className)}
    >
      <Icon name="angra" className="size-5" />
      {t('play.takeBack')}
    </Button>
  );
}
