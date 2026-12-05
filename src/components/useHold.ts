import { useCallback, useEffect, useRef, useState } from 'react';

export const HOLD_MS = 3000;

/**
 * The logic of "hold to confirm": `start` begins the count, `cancel` (a release, a finger sliding
 * off, focus moving away) ends it, and `onComplete` is called once, only if the hold lasted the
 * whole time. A quick tap starts and cancels and so never fires. Where the hold comes from (a
 * finger, a mouse, a key) is the caller's business; see `HoldButton`.
 */
export function useHold({
  onComplete,
  durationMs = HOLD_MS,
}: {
  onComplete: () => void;
  durationMs?: number;
}) {
  const [secondsHeld, setSecondsHeld] = useState<number | null>(null);
  const timers = useRef<{ done: number; tick: number } | null>(null);
  const latest = useRef(onComplete);
  useEffect(() => {
    latest.current = onComplete;
  });

  const stop = useCallback(() => {
    if (!timers.current) return;
    window.clearTimeout(timers.current.done);
    window.clearInterval(timers.current.tick);
    timers.current = null;
  }, []);

  const cancel = useCallback(() => {
    stop();
    setSecondsHeld(null);
  }, [stop]);

  const start = useCallback(() => {
    if (timers.current) return;
    setSecondsHeld(0);
    timers.current = {
      tick: window.setInterval(() => setSecondsHeld((held) => (held ?? 0) + 1), 1000),
      done: window.setTimeout(() => {
        stop();
        setSecondsHeld(null);
        latest.current();
      }, durationMs),
    };
  }, [durationMs, stop]);

  // Leaving the screen mid-hold must not confirm anything.
  useEffect(() => stop, [stop]);

  const total = Math.ceil(durationMs / 1000);
  return {
    holding: secondsHeld !== null,
    /** Whole seconds to go, for a count the child can read. The full time while idle. */
    secondsLeft: Math.max(1, total - (secondsHeld ?? 0)),
    /** The seconds in all, which is what an idle hint should say. */
    totalSeconds: total,
    start,
    cancel,
  };
}
