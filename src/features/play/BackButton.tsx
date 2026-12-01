import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { ICON_BUTTON_CLASS } from '../../components/iconButtonClass';

/**
 * The way back to the start page: an arrow with no text, so it takes no room beside the board.
 * The name for screen readers (and the tooltip) is the only label, and the tap area is 48 px.
 */
export function BackButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const label = t('play.backLabel');
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void navigate('/')}
      className={cx(ICON_BUTTON_CLASS, className)}
    >
      <Icon name="tillbaka" className="size-7" />
    </button>
  );
}
