import { Chess, type Square } from 'chess.js';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gameResult } from '../chess/result';
import { Button } from '../components/Button';
import { Board } from '../features/play/board/Board';

/**
 * Trial page at #/board-check (not linked). It is a two-player board with no rules of its own, so
 * Claude can test tap, drag, dots, flip and touch size under device emulation. Promotion is
 * always a queen here; the real picker arrives with the game screen in T7.
 */
export function BoardCheckPage() {
  const { t } = useTranslation();
  const [pgn, setPgn] = useState('');
  const [lastMove, setLastMove] = useState<[string, string] | undefined>();
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  const game = new Chess();
  game.loadPgn(pgn);
  const result = gameResult({ pgn });

  function onMove(from: string, to: string) {
    game.move({ from: from as Square, to: to as Square, promotion: 'q' });
    setPgn(game.pgn());
    setLastMove([from, to]);
  }

  function reset() {
    setPgn('');
    setLastMove(undefined);
  }

  const status =
    result.status === 'checkmate'
      ? t('boardCheck.checkmate')
      : result.status === 'draw'
        ? t('boardCheck.draw')
        : t(game.turn() === 'w' ? 'boardCheck.whiteToMove' : 'boardCheck.blackToMove');

  return (
    <div className="flex w-full flex-col items-center gap-4 rounded-xl border-2 border-border bg-surface p-2 text-center sm:p-6">
      <h1 className="text-3xl font-extrabold">{t('boardCheck.title')}</h1>
      <Board
        className="w-full max-w-[min(100%,70dvh)]"
        fen={game.fen()}
        orientation={orientation}
        movableColor={result.status === 'ongoing' ? 'both' : 'none'}
        lastMove={lastMove}
        onMove={onMove}
      />
      <p role="status" data-testid="board-status">
        {status}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          variant="secondary"
          onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
        >
          {t('boardCheck.flip')}
        </Button>
        <Button variant="secondary" onClick={reset}>
          {t('boardCheck.reset')}
        </Button>
      </div>
    </div>
  );
}
