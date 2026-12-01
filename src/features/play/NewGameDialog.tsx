import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { LEVELS, type LevelId } from '../../engine/levels';
import type { Opponent, Orientation } from './game-store';

interface NewGameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the chosen opponent, or null for a game for two. */
  onStart: (opponent: Opponent | null) => void;
}

type Choice = 'friend' | LevelId;

const LEVEL_COUNT = LEVELS.length;

/** Dots that fill up with the level, so the order shows without reading. Hidden from screen readers, which hear the description instead. */
function Dots({ filled }: { filled: number }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: LEVEL_COUNT }, (_, index) => (
        <span
          key={index}
          data-filled={index < filled}
          className="size-3 rounded-full border-2 border-current data-[filled=true]:bg-current"
        />
      ))}
    </span>
  );
}

/** One choice in a group. A pressed look and `aria-pressed` say which one is picked. */
function Option({
  pressed,
  onPress,
  level,
  children,
}: {
  pressed: boolean;
  onPress: () => void;
  /** For an animal: how hard it is, shown as dots and read out as a description. */
  level?: number;
  children: string;
}) {
  const { t } = useTranslation();
  const descriptionId = useId();
  return (
    // `contents` keeps the wrapper out of the grid. The description is a sibling, not a child,
    // so it does not become part of the button's name.
    <div className="contents">
      <Button
        variant={pressed ? 'primary' : 'secondary'}
        size="lg"
        aria-pressed={pressed}
        aria-describedby={level ? descriptionId : undefined}
        onClick={onPress}
        className={level ? 'flex-col gap-1' : undefined}
      >
        {children}
        {level && <Dots filled={level} />}
      </Button>
      {level && (
        <span id={descriptionId} className="sr-only">
          {t('play.setup.levelOf', { level, total: LEVEL_COUNT })}
        </span>
      )}
    </div>
  );
}

/** Who to play and, against the computer, which colour. The first thing a child sees. */
export function NewGameDialog({ open, onOpenChange, onStart }: NewGameDialogProps) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<Choice>(1);
  const [color, setColor] = useState<Orientation>('white');

  function start() {
    const level = choice === 'friend' ? null : choice;
    onStart(level ? { level, plays: color === 'white' ? 'black' : 'white' } : null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t('play.setup.title')}>
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-lg font-bold">{t('play.setup.opponent')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {LEVELS.map(({ id }) => (
              <Option key={id} level={id} pressed={choice === id} onPress={() => setChoice(id)}>
                {t(`play.level.${id}`)}
              </Option>
            ))}
            <Option pressed={choice === 'friend'} onPress={() => setChoice('friend')}>
              {t('play.setup.friend')}
            </Option>
          </div>
        </fieldset>

        {choice !== 'friend' && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-lg font-bold">{t('play.setup.color')}</legend>
            <div className="grid grid-cols-2 gap-2">
              <Option pressed={color === 'white'} onPress={() => setColor('white')}>
                {t('play.side.white')}
              </Option>
              <Option pressed={color === 'black'} onPress={() => setColor('black')}>
                {t('play.side.black')}
              </Option>
            </div>
          </fieldset>
        )}

        <Button size="lg" onClick={start}>
          {t('play.setup.start')}
        </Button>
      </div>
    </Dialog>
  );
}
