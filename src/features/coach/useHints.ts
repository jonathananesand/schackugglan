import { useCallback, useEffect, useRef, useState } from 'react';
import type { Side } from '../../chess/detectors';
import type { Engine } from '../../engine/engine';
import { getHint, type Hint, type HintTier } from './hints';

interface State {
  /** The position this state belongs to. Anything else means "no hint yet". */
  key: object | null;
  tier: 0 | HintTier;
  hint: Hint | null;
  /** Tier 3 is being worked out by the engine. */
  asking: boolean;
  /** The last ask failed (the engine); the tier is the one before it. */
  failed: boolean;
}

const NONE: State = { key: null, tier: 0, hint: null, asking: false, failed: false };

export interface HintsOptions {
  fen: string;
  /** The child's colour. It has to be that colour's turn. */
  side: Side;
  /**
   * Identifies the position. A new object (a new move list, a new game) wipes the hint, so a hint
   * never outlives the move that follows it, even when the same position comes back.
   */
  resetKey: object;
  /** False while help cannot be given: the computer is thinking, the game is over. */
  enabled: boolean;
  /** The engine for tier 3, asked for only then, so tiers 1 and 2 never start it. */
  getEngine: () => Promise<Engine>;
}

export interface Hints {
  /** How far the child has asked: 0 is nothing yet. */
  tier: 0 | HintTier;
  /** What to show for that tier. After a failed tier 3 it is still the one before. */
  hint: Hint | null;
  asking: boolean;
  failed: boolean;
  /** Gives the next tier. Does nothing when help is not allowed, while asking, or after tier 3. */
  ask: () => void;
  /** Takes the hint away and starts again from tier 1. */
  dismiss: () => void;
}

/**
 * The tiers of a hint, one more each time the child asks, wiped by the next move. Hints are only
 * ever given by `ask`, never by themselves. The words and squares come from `getHint`.
 */
export function useHints({ fen, side, resetKey, enabled, getEngine }: HintsOptions): Hints {
  const [state, setState] = useState<State>(NONE);
  const current = state.key === resetKey ? state : NONE;

  // The position the child is looking at now, and how often they have closed the hint, to tell
  // when an answer has come too late.
  const live = useRef(resetKey);
  const closed = useRef(0);
  useEffect(() => {
    live.current = resetKey;
  }, [resetKey]);

  const ask = useCallback(() => {
    if (!enabled || current.asking || current.tier === 3) return;
    const tier = (current.tier + 1) as HintTier;
    const key = resetKey;
    const closedThen = closed.current;
    const stillHere = () => live.current === key && closed.current === closedThen;
    const from = current.tier === 0 ? { ...NONE, key } : current;

    // Questions to the engine are only made when it is needed, so tiers 1 and 2 never wake it.
    const lazy: Engine = {
      init: async () => (await getEngine()).init(),
      bestMove: async (...args) => (await getEngine()).bestMove(...args),
      candidates: async (...args) => (await getEngine()).candidates(...args),
      evaluate: async (...args) => (await getEngine()).evaluate(...args),
      dispose: () => {},
    };

    if (tier === 3) setState({ ...from, asking: true, failed: false });
    getHint(fen, side, tier, lazy).then(
      (hint) => {
        if (stillHere()) setState({ key, tier, hint, asking: false, failed: false });
      },
      () => {
        // Stay on the tier the child had, and let them ask again.
        if (stillHere()) setState({ ...from, asking: false, failed: true });
      },
    );
  }, [enabled, current, resetKey, fen, side, getEngine]);

  const dismiss = useCallback(() => {
    closed.current += 1;
    setState(NONE);
  }, []);

  return {
    tier: current.tier,
    hint: current.hint,
    asking: current.asking,
    failed: current.failed,
    ask,
    dismiss,
  };
}
