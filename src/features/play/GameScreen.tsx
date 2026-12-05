import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Avatar } from '../profiles/Avatar';
import { activeProfile, useProfiles } from '../profiles/profiles-store';
import { useLoadProfiles } from '../profiles/useLoadProfiles';
import { Board } from './board/Board';
import { BackButton } from '../../components/BackButton';
import { describeOwnMove } from './describe';
import { describeEnding } from './ending';
import { chooseEngineMove } from './engine-player';
import { useGame, type Orientation, type PromotionPiece } from './game-store';
import { ANIMALS } from './opponents';
import { PlayerBar, type PlayerBarProps } from './PlayerBar';
import { PromotionDialog } from './PromotionDialog';
import { ResultView } from './ResultView';

/** One game at a time: against the computer, or two people sharing the device. */
export function GameScreen() {
  const { t } = useTranslation();
  const game = useGame();
  const { started, view, orientation, opponent, engineFailed, tryMove, moves } = game;
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  // Who is playing: shown on the child's bar when it is "you against the computer".
  const me = useProfiles(activeProfile);
  useLoadProfiles();

  const over = view.result.status !== 'ongoing';
  const ending = describeEnding(t, { view, plies: moves.length, opponent });
  const engineToMove = opponent !== null && opponent.plays === view.turn && !over;

  // Whenever it may have become the computer's turn, ask. The store ignores calls it does not need.
  const { requestEngineMove } = game;
  useEffect(() => {
    void requestEngineMove(chooseEngineMove);
  }, [requestEngineMove, opponent, view.fen, engineFailed]);

  const movableColor =
    over || pending || engineToMove || engineFailed
      ? 'none'
      : opponent
        ? opponent.plays === 'white'
          ? 'black'
          : 'white'
        : 'both';

  function onBoardMove(from: string, to: string) {
    if (tryMove(from, to) === 'promotion') setPending({ from, to });
  }

  function choosePiece(piece: PromotionPiece) {
    if (pending) tryMove(pending.from, pending.to, piece);
    setPending(null);
  }

  // Nothing to show before a game has been started (a reload, or a link to #/play).
  if (!started) return <Navigate to="/play/new" replace />;

  // The child is at the bottom of the board; the other side (the animal, or a friend) above.
  const bottom = orientation;
  const top: Orientation = bottom === 'white' ? 'black' : 'white';
  const animal = opponent ? ANIMALS.find((a) => a.id === opponent.level)! : null;

  const barFor = (color: Orientation): PlayerBarProps => {
    const isAnimal = animal !== null && opponent!.plays === color;
    // The active profile is "you" on the bottom bar, against the computer or a friend. The friend
    // on the same screen is "Kompis". With nobody active, two people sharing the screen stay Vit
    // and Svart.
    const you = !isAnimal && (opponent !== null || color === bottom) ? me : undefined;
    const friend = opponent === null && me !== undefined && color === top;
    const mine = view.turn === color && !over;
    const moved = view.last && (view.last.color === 'w' ? 'white' : 'black') === color;
    return {
      name: isAnimal
        ? t(`bar.animal.${animal.id}`)
        : opponent
          ? (you?.name ?? t('bar.you'))
          : friend
            ? t('bar.friend')
            : (you?.name ?? t(`play.side.${color}`)),
      avatar: isAnimal ? (
        animal.emoji
      ) : you ? (
        <Avatar animal={you.animal} className="size-full" />
      ) : (
        <Icon name="figur" className="size-7" />
      ),
      avatarClass: isAnimal || you ? 'bg-surface-alt' : 'bg-accent text-ink',
      color,
      showColor: opponent !== null || me !== undefined,
      level: isAnimal ? animal.id : undefined,
      active: mine,
      yourTurn: mine && !isAnimal && !engineFailed,
      thinking: isAnimal && engineToMove && !engineFailed,
      line: moved && view.last ? describeOwnMove(t, view.last) : '',
      captured: view.captured[color],
    };
  };

  return (
    <main className="flex min-h-dvh items-center justify-center gap-8 p-(--pad) [--bar-h:60px] [--pad:0.5rem] sm:[--bar-h:68px] sm:[--pad:1rem] short:[--bar-h:52px]">
      <BackButton to="/play/new" className="absolute top-2 left-2 z-10" />
      {/* While the result is up, its title is the page's heading. */}
      {!ending && <h1 className="sr-only">{t('play.title')}</h1>}
      {/*
        Bar, board, bar: one column as wide as the board plus the 1.25rem the board keeps for its
        coordinates, and as tall as the screen allows. The bars start where the squares do.
      */}
      <div className="board-column flex shrink-0 flex-col">
        <PlayerBar {...barFor(top)} className="ml-5" />
        <Board
          label={t('play.boardLabel')}
          className="w-full"
          fen={view.fen}
          orientation={orientation}
          movableColor={movableColor}
          lastMove={view.lastMove}
          onMove={onBoardMove}
        />
        <PlayerBar {...barFor(bottom)} className="ml-5" />
        {engineFailed && (
          // Over the board, which is locked anyway: below the bars it would push the page off short screens.
          <div
            role="alert"
            className="fixed inset-x-4 top-1/2 z-20 mx-auto flex max-w-sm -translate-y-1/2 flex-col gap-2 rounded-xl bg-surface p-4 shadow-xl"
          >
            <p className="font-bold">{t('play.engineFailed.title')}</p>
            <p className="text-ink-muted">{t('play.engineFailed.body')}</p>
            <Button size="lg" onClick={game.retryEngine}>
              {t('common.retry')}
            </Button>
            <Button variant="secondary" size="lg" onClick={game.playWithFriend}>
              {t('play.engineFailed.withFriend')}
            </Button>
          </div>
        )}
      </div>

      <PromotionDialog
        open={pending !== null}
        onChoose={choosePiece}
        onCancel={() => setPending(null)}
      />
      {ending && <ResultView ending={ending} />}
    </main>
  );
}
