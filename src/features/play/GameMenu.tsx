import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, buttonClasses } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Icon } from '../../components/Icon';

interface GameMenuProps {
  onFlip: () => void;
  onNewGame: () => void;
}

/** The one button beside the board. It keeps the strip small: everything else is in the dialog. */
export function GameMenu({ onFlip, onNewGame }: GameMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  // Flipping and starting over are done at once, so the menu closes and the board is in view.
  function run(action: () => void) {
    action();
    setOpen(false);
  }

  const item = 'w-full justify-start';
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={t('play.menu.title')}
      trigger={
        <Button variant="secondary" size="lg" className="w-full">
          <Icon name="meny" />
          {t('play.menu.button')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Button variant="secondary" size="lg" className={item} onClick={() => run(onFlip)}>
          <Icon name="vand-bradet" />
          {t('play.flip')}
        </Button>
        <Button variant="secondary" size="lg" className={item} onClick={() => run(onNewGame)}>
          <Icon name="spela" />
          {t('play.newGame')}
        </Button>
        <Link to="/" className={`${buttonClasses('secondary', 'lg')} ${item}`}>
          <Icon name="hem" />
          {t('play.back')}
        </Link>
      </div>
    </Dialog>
  );
}
