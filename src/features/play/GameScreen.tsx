import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Owl } from '../../components/Owl';
import { SpeechBubble } from '../../components/SpeechBubble';
import { Board } from './board/Board';
import { describeMove, describeResult } from './describe';
import { useGame, type PromotionPiece } from './game-store';
import { GameMenu } from './GameMenu';
import { moodForResult } from './owl-mood';
import { PromotionDialog } from './PromotionDialog';

/** Two players share one device. The opponent from the engine arrives in T13. */
export function GameScreen() {
  const { t } = useTranslation();
  const { view, orientation, tryMove, newGame, flip } = useGame();
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [dismissedGame, setDismissedGame] = useState<string | null>(null);

  const over = view.result.status !== 'ongoing';
  const resultText = describeResult(t, view.result);
  const lastText = view.last ? describeMove(t, view.last) : '';

  function onBoardMove(from: string, to: string) {
    if (tryMove(from, to) === 'promotion') setPending({ from, to });
  }

  function choosePiece(piece: PromotionPiece) {
    if (pending) tryMove(pending.from, pending.to, piece);
    setPending(null);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-3 p-2 sm:p-4 landscape:flex-row landscape:gap-6">
      <Board
        label={t('play.boardLabel')}
        className="w-full max-w-[min(100%,calc(100dvh-15rem))] landscape:max-w-[calc(100dvh-3.5rem)]"
        fen={view.fen}
        orientation={orientation}
        movableColor={over || pending ? 'none' : 'both'}
        lastMove={view.lastMove}
        onMove={onBoardMove}
      />

      <aside className="flex w-full max-w-md flex-col gap-3 landscape:w-52 landscape:shrink-0">
        <h1 className="sr-only">{t('play.title')}</h1>
        <div className="flex items-start gap-3 landscape:flex-col landscape:items-center">
          <Owl
            mood={moodForResult(view.result)}
            className="size-28 landscape:size-24 landscape:[@media(min-height:560px)]:size-40"
          />
          <SpeechBubble className="min-h-20 flex-1 landscape:w-full">
            {/* Read aloud by screen readers after every move, and shown to everyone. The owl stays outside it. */}
            <div role="status" aria-live="polite" data-testid="board-status">
              <p className="text-lg font-bold">{over ? resultText : t(`play.turn.${view.turn}`)}</p>
              {lastText && <p className="text-ink-muted">{lastText}</p>}
            </div>
          </SpeechBubble>
        </div>
        <GameMenu onFlip={flip} onNewGame={newGame} />
      </aside>

      <PromotionDialog
        open={pending !== null}
        onChoose={choosePiece}
        onCancel={() => setPending(null)}
      />
      <Dialog
        open={over && dismissedGame !== view.pgn}
        onOpenChange={(open) => !open && setDismissedGame(view.pgn)}
        title={t('play.gameOver.title')}
        description={resultText}
      >
        <Button
          onClick={() => {
            newGame();
            setDismissedGame(null);
          }}
        >
          {t('play.newGame')}
        </Button>
      </Dialog>
    </main>
  );
}
