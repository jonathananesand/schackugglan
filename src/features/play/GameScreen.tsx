import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BrandMark } from '../../components/BrandMark';
import { buttonClasses, Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Board } from './board/Board';
import { describeMove, describeResult } from './describe';
import { useGame, type PromotionPiece } from './game-store';
import { MoveInput } from './MoveInput';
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
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col items-center justify-center gap-4 p-3 sm:p-6 landscape:flex-row landscape:items-start landscape:gap-8 landscape:[@media(min-height:700px)]:items-center">
      <Board
        label={t('play.boardLabel')}
        className="w-full max-w-[min(100%,calc(100dvh-14rem))] landscape:max-w-[min(62%,calc(100dvh-3rem))]"
        fen={view.fen}
        orientation={orientation}
        movableColor={over || pending ? 'none' : 'both'}
        lastMove={view.lastMove}
        onMove={onBoardMove}
      />

      <aside className="flex w-full flex-col gap-4 rounded-xl border-2 border-border bg-surface p-4 sm:p-6 landscape:max-w-sm landscape:flex-1">
        <BrandMark />
        <h1 className="text-2xl font-extrabold">{t('play.title')}</h1>

        {/* Read aloud by screen readers after every move, and shown to everyone. */}
        <div role="status" aria-live="polite" data-testid="board-status" className="min-h-24">
          <p className="text-xl font-bold">{over ? resultText : t(`play.turn.${view.turn}`)}</p>
          {lastText && <p className="text-ink-muted">{lastText}</p>}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={flip}>
            {t('play.flip')}
          </Button>
          <Button variant={over ? 'primary' : 'secondary'} onClick={newGame}>
            {t('play.newGame')}
          </Button>
        </div>

        <MoveInput fen={view.fen} disabled={over || pending !== null} onMove={onBoardMove} />

        <Link to="/" className={buttonClasses('secondary')}>
          {t('play.back')}
        </Link>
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
