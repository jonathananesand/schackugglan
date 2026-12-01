import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Owl } from '../../components/Owl';
import { SpeechBubble } from '../../components/SpeechBubble';
import { Board } from './board/Board';
import { BackButton } from './BackButton';
import { describeMove, describeResult } from './describe';
import { chooseEngineMove, useEngineStatus } from './engine-player';
import { useGame, type PromotionPiece } from './game-store';
import { NewGameDialog } from './NewGameDialog';
import { moodForGame } from './owl-mood';
import { PromotionDialog } from './PromotionDialog';

/** One game at a time: against the computer, or two people sharing the device. */
export function GameScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const game = useGame();
  const { view, orientation, opponent, engineFailed, tryMove } = game;
  const awake = useEngineStatus((state) => state.awake);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [dismissedGame, setDismissedGame] = useState<string | null>(null);
  // Every visit starts by choosing who to play, even with a game still in memory. New games are
  // started from the start page, so leaving the chooser without starting goes back there.
  const [choosing, setChoosing] = useState(true);

  const over = view.result.status !== 'ongoing';
  const resultText = describeResult(t, view.result);
  const lastText = view.last ? describeMove(t, view.last) : '';
  const engineToMove = opponent !== null && opponent.plays === view.turn && !over;

  // Whenever it may have become the computer's turn, ask. The store ignores calls it does not need.
  const { requestEngineMove } = game;
  useEffect(() => {
    void requestEngineMove(chooseEngineMove);
  }, [requestEngineMove, opponent, view.fen, engineFailed]);

  let statusText = t(`play.turn.${view.turn}`);
  if (over) statusText = resultText;
  else if (engineFailed) statusText = t('play.engineFailed.title');
  else if (engineToMove) statusText = t(awake ? 'play.thinking' : 'play.waking');
  else if (opponent) statusText = t('play.you');

  const movableColor =
    over || pending || choosing || engineToMove || engineFailed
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

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-3 p-2 sm:p-4 landscape:flex-row landscape:gap-6 wide:max-w-[80.25rem]">
      <BackButton className="absolute top-2 left-2 z-10" />
      <Board
        label={t('play.boardLabel')}
        className="w-full max-w-[min(100%,calc(100dvh-15rem))] landscape:max-w-[calc(100dvh-3.5rem)]"
        fen={view.fen}
        orientation={orientation}
        movableColor={movableColor}
        lastMove={view.lastMove}
        onMove={onBoardMove}
      />

      {/*
        The coach. Upright screens: a row as wide as the board (the 1.25rem is the room the board
        keeps for its coordinates), owl on the left. Landscape: a narrow column beside the board,
        owl on top. Wide landscape screens have room for a bigger owl in a wider column.
      */}
      <aside className="flex w-full max-w-[min(100%,calc(100dvh-15rem))] flex-col gap-3 pl-5 landscape:w-52 landscape:max-w-none landscape:shrink-0 landscape:pl-0 wide:w-85">
        <h1 className="sr-only">{t('play.title')}</h1>
        <div className="flex items-center gap-3 landscape:flex-col">
          <Owl
            mood={moodForGame(view.result, { thinking: engineToMove, engineFailed })}
            className="portrait:size-32 portrait:min-[480px]:size-[150px] landscape:size-24 landscape:[@media(min-height:560px)]:size-40 wide:[@media(min-height:560px)]:size-60"
          />
          <SpeechBubble className="min-h-20 flex-1 landscape:w-full">
            {/* Read aloud by screen readers after every move, and shown to everyone. The owl stays outside it. */}
            <div role="status" aria-live="polite" data-testid="board-status">
              <p className="text-lg font-bold">{statusText}</p>
              {lastText && <p className="text-ink-muted">{lastText}</p>}
            </div>
          </SpeechBubble>
        </div>
        {engineFailed && (
          <div role="alert" className="flex flex-col gap-2">
            <p className="text-ink-muted">{t('play.engineFailed.body')}</p>
            <Button size="lg" onClick={game.retryEngine}>
              {t('common.retry')}
            </Button>
            <Button variant="secondary" size="lg" onClick={game.playWithFriend}>
              {t('play.engineFailed.withFriend')}
            </Button>
          </div>
        )}
      </aside>

      <PromotionDialog
        open={pending !== null}
        onChoose={choosePiece}
        onCancel={() => setPending(null)}
      />
      <NewGameDialog
        open={choosing}
        onOpenChange={(open) => !open && void navigate('/')}
        onStart={(chosen) => {
          game.newGame(chosen);
          setChoosing(false);
          setDismissedGame(null);
        }}
      />
      <Dialog
        open={over && dismissedGame !== view.pgn && !choosing}
        onOpenChange={(open) => !open && setDismissedGame(view.pgn)}
        title={t('play.gameOver.title')}
        description={resultText}
      >
        <Button
          onClick={() => {
            setDismissedGame(view.pgn);
            setChoosing(true);
          }}
        >
          {t('play.newGame')}
        </Button>
      </Dialog>
    </main>
  );
}
