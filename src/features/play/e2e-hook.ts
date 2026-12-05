import { Chess } from 'chess.js';
import { replay, useGame, type Opponent, type PlayedMove } from './game-store';

/**
 * A way for the browser tests to put the game in a position that would take minutes to play,
 * such as a finished game with the computer. It is only built into the app when it is made
 * with VITE_E2E_HOOKS=1 (see main.tsx and playwright.config.ts), never into the real site.
 */
declare global {
  interface Window {
    __schackugglan?: {
      /**
       * Starts a game that has already been played to the end of `pgn` (which may also stop
       * halfway, to look at a position). `owlHelps` turns on "Ugglan hjälper mig". Then go to #/play.
       */
      loadGame: (game: { pgn: string; opponent: Opponent | null; owlHelps?: boolean }) => void;
    };
  }
}

window.__schackugglan = {
  loadGame({ pgn, opponent, owlHelps = false }) {
    const chess = new Chess();
    chess.loadPgn(pgn);
    const moves: PlayedMove[] = chess.history({ verbose: true }).map(({ from, to, promotion }) => ({
      from,
      to,
      ...(promotion && { promotion: promotion as PlayedMove['promotion'] }),
    }));
    useGame.setState((state) => ({
      gameNo: state.gameNo + 1,
      moves,
      view: replay(moves).view,
      started: true,
      owlHelps,
      opponent,
      thinking: false,
      engineFailed: false,
      orientation: opponent?.plays === 'white' ? 'black' : 'white',
    }));
  },
};
