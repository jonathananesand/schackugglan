import { create } from 'zustand';
import { chooseMove } from '../../engine/choose-move';
import { createEngine, type Engine } from '../../engine/engine';
import type { MoveChooser } from './game-store';

/** Whether the engine has started at least once this visit, so the screen can say "waking up" before that. */
export const useEngineStatus = create<{ awake: boolean }>(() => ({ awake: false }));

let engine: Promise<Engine> | null = null;

/**
 * The one engine of the app. The Stockfish worker file is imported only here, on first use, so a
 * visit that never plays the computer downloads none of it.
 */
function sharedEngine(): Promise<Engine> {
  engine ??= import('../../engine/worker').then(({ workerTransport }) =>
    createEngine({ createTransport: workerTransport }),
  );
  // A failed import should not stick: the next question tries again.
  engine.catch(() => (engine = null));
  return engine;
}

/** The move chooser the game screen uses. */
export const chooseEngineMove: MoveChooser = async (fen, level) => {
  const ready = await sharedEngine();
  await ready.init();
  useEngineStatus.setState({ awake: true });
  return chooseMove(ready, fen, level, Math.random);
};

/**
 * The same engine for the hints of the Tips button (tier 3 asks it for a move). Questions are
 * answered one at a time, so a hint never runs alongside the computer's own move.
 */
export async function hintEngine(): Promise<Engine> {
  const ready = await sharedEngine();
  await ready.init();
  useEngineStatus.setState({ awake: true });
  return ready;
}
