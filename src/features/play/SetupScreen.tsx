import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { Owl } from '../../components/Owl';
import { RadioGroup, type RadioOption } from '../../components/RadioGroup';
import { SpeechBubble } from '../../components/SpeechBubble';
import {
  loadPlayPrefs,
  savePlayPrefs,
  type Color,
  type OpponentChoice,
} from '../../storage/device-prefs';
import { BackButton } from '../../components/BackButton';
import { CoachToggle } from '../coach/CoachToggle';
import { owlHelpsSetting } from '../coach/owl-helps-setting';
import { useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { Dots } from './Dots';
import { useGame } from './game-store';
import { ANIMALS, FRIEND } from './opponents';

/** What the switch says for one profile (null: nobody chosen). */
interface ProfileAnswer {
  profileId: number | null;
  on: boolean;
}

/** Who to play and, against the computer, which colour. The yellow "choosing" screen before a game. */
export function SetupScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const newGame = useGame((state) => state.newGame);
  const [remembered] = useState(loadPlayPrefs);
  // The result screen can suggest an animal. It is only a preselection: nothing is saved until Starta.
  const suggested = (useLocation().state as { opponent?: unknown } | null)?.opponent;
  const [opponent, setOpponent] = useState<OpponentChoice>(
    ANIMALS.find((animal) => animal.id === suggested)?.id ?? remembered.opponent,
  );
  const [color, setColor] = useState<Color>(remembered.color);

  // "Ugglan hjälper mig" is kept per profile (or on the device when nobody is chosen). Two answers
  // can exist, each tied to the profile it was given for, so a change of profile never carries one
  // over: what the child pressed on the switch, and what storage said. The press wins.
  useLoadProfiles();
  const profilesReady = useProfiles(
    (state) => state.status !== 'idle' && state.status !== 'loading',
  );
  const profileId = useProfiles((state) => state.activeId);
  const [pressedOwlHelps, setPressedOwlHelps] = useState<ProfileAnswer | null>(null);
  const [storedOwlHelps, setStoredOwlHelps] = useState<ProfileAnswer | null>(null);
  const answerFor = (answer: ProfileAnswer | null) =>
    answer?.profileId === profileId ? answer.on : undefined;
  // Undefined until the profiles are known and the answer has arrived (or the child has pressed).
  const owlHelps = profilesReady
    ? (answerFor(pressedOwlHelps) ?? answerFor(storedOwlHelps))
    : undefined;
  useEffect(() => {
    if (!profilesReady) return;
    let current = true;
    void owlHelpsSetting.load(profileId).then((on) => {
      if (current) setStoredOwlHelps({ profileId, on });
    });
    return () => {
      current = false;
    };
  }, [profilesReady, profileId]);

  // Starta pressed before the answer was known: the game starts as soon as it is.
  const [starting, setStarting] = useState(false);
  const begin = useEffectEvent((owlHelpsOn: boolean) => {
    savePlayPrefs({ opponent, color });
    // The choice is remembered even when this game is for two, where it does not apply.
    void owlHelpsSetting.save(profileId, owlHelpsOn);
    newGame(
      opponent === 'friend'
        ? null
        : { level: opponent, plays: color === 'white' ? 'black' : 'white' },
      { owlHelps: opponent !== 'friend' && owlHelpsOn },
    );
    void navigate('/play');
  });
  useEffect(() => {
    if (starting && owlHelps !== undefined) begin(owlHelps);
  }, [starting, owlHelps]);

  // The board is a separate chunk. Fetch it while the child chooses, so Starta does not meet a blank page.
  useEffect(() => {
    void import('./GameScreen');
  }, []);

  const start = () => setStarting(true);

  const cardClass = (checked: boolean) =>
    cx(
      'lip flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 transition-colors max-sm:py-2 landscape:min-h-[120px] min-[1000px]:landscape:min-h-[150px] short:landscape:min-h-[84px] short:landscape:py-1.5',
      checked ? 'bg-primary text-on-primary' : 'bg-surface text-ink hover:bg-surface-alt',
    );

  const opponents: RadioOption<OpponentChoice>[] = [
    ...ANIMALS.map(({ id, emoji }) => {
      const name = t(`play.level.${id}`);
      return {
        value: id,
        label: t('setup.level', { name, n: id }),
        className: cardClass,
        children: (
          <>
            <span
              aria-hidden="true"
              className="text-4xl leading-none landscape:text-4xl min-[1000px]:landscape:text-5xl short:landscape:text-3xl"
            >
              {emoji}
            </span>
            <span className="font-display text-lg leading-tight font-extrabold landscape:text-xl min-[1000px]:landscape:text-2xl short:landscape:text-base">
              {name}
            </span>
            <Dots filled={id} onDark={opponent === id} />
          </>
        ),
      } satisfies RadioOption<OpponentChoice>;
    }),
    {
      value: 'friend',
      label: t('setup.friendLabel', { name: t('setup.friend'), players: t('setup.twoPlayers') }),
      className: cardClass,
      children: (
        <>
          <span
            aria-hidden="true"
            className="text-4xl leading-none landscape:text-4xl min-[1000px]:landscape:text-5xl short:landscape:text-3xl"
          >
            {FRIEND.emoji}
          </span>
          <span className="font-display text-lg leading-tight font-extrabold landscape:text-xl min-[1000px]:landscape:text-2xl short:landscape:text-base">
            {t('setup.friend')}
          </span>
          <span
            aria-hidden="true"
            className={cx(
              'text-sm font-bold',
              opponent === 'friend' ? 'text-surface-alt' : 'text-ink-muted',
            )}
          >
            {t('setup.twoPlayers')}
          </span>
        </>
      ),
    },
  ];

  const pill = (glyph: string, text: string): Omit<RadioOption<Color>, 'value'> => ({
    className: (checked) =>
      cx(
        'lip inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-lg font-bold transition-colors short:landscape:px-4',
        checked ? 'bg-primary text-on-primary' : 'bg-surface text-ink hover:bg-surface-alt',
      ),
    children: (
      <>
        <span aria-hidden="true">{glyph}</span>
        {text}
      </>
    ),
  });
  const sides: RadioOption<Color>[] = [
    { value: 'white', ...pill('♔', t('setup.white')) },
    { value: 'black', ...pill('♚', t('setup.black')) },
  ];

  const key = opponent === 'friend' ? FRIEND.key : ANIMALS.find((a) => a.id === opponent)!.key;

  return (
    <main className="brand-checker relative min-h-dvh bg-accent">
      <BackButton to="/" className="absolute top-2 left-2 z-10" />
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 px-4 pt-16 pb-8 max-sm:pt-14 max-sm:pb-4 landscape:min-h-dvh landscape:flex-row landscape:items-center landscape:gap-8 landscape:px-10 landscape:py-8 min-[1000px]:landscape:gap-14 short:landscape:py-0">
        {/* The owl: beside its bubble on a phone, above it on a wide screen. */}
        <div className="flex items-center gap-4 landscape:w-[200px] short:landscape:w-40 landscape:shrink-0 landscape:flex-col landscape:gap-4 min-[1000px]:landscape:w-[300px] min-[1000px]:landscape:gap-5">
          <Owl
            mood="neutral"
            className="size-[92px] sm:size-[130px] landscape:size-[140px] min-[1000px]:landscape:size-[220px] short:landscape:size-24"
          />
          <SpeechBubble className="flex-1 landscape:w-full">
            <p aria-live="polite" className="text-base font-bold min-[1000px]:landscape:text-lg">
              {t(`owl.${key}`)}
            </p>
          </SpeechBubble>
        </div>

        <div className="flex flex-1 flex-col gap-5 max-sm:gap-4 short:landscape:gap-2.5">
          <h1 className="text-3xl leading-tight text-ink landscape:text-4xl min-[1000px]:landscape:text-[3.25rem] short:landscape:sr-only">
            {t('setup.title')}
          </h1>

          <RadioGroup
            label={t('setup.title')}
            value={opponent}
            onChange={setOpponent}
            options={opponents}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 min-[1000px]:landscape:gap-4 short:landscape:gap-2"
          />

          {opponent !== 'friend' && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 short:landscape:flex-nowrap short:landscape:gap-x-3">
              <span aria-hidden="true" className="text-lg font-bold text-ink">
                {t('setup.side')}
              </span>
              <RadioGroup
                label={t('setup.side')}
                value={color}
                onChange={setColor}
                options={sides}
                className="flex gap-3 max-sm:w-full max-sm:[&>*]:flex-1"
              />
            </div>
          )}

          {opponent !== 'friend' && (
            <CoachToggle
              checked={owlHelps ?? false}
              onChange={(on) => setPressedOwlHelps({ profileId, on })}
            />
          )}

          <Button
            size="xl"
            className="w-full max-sm:min-h-16! max-sm:text-2xl! short:landscape:min-h-12! short:landscape:py-2! short:landscape:text-2xl!"
            onClick={start}
          >
            <Icon name="spela" className="size-7" />
            {t('setup.start')}
          </Button>
        </div>
      </div>
    </main>
  );
}
