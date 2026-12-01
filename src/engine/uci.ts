import type { Line } from './engine';

/** A forced mate scores this minus the plies to mate, so it outranks any material score. */
export const MATE_CP = 100_000;

/** The move in a `bestmove` line, or null for "(none)" (no legal move) and for anything else. */
export function parseBestMove(text: string): string | null {
  const move = /^bestmove (\S+)/.exec(text)?.[1];
  return move && move !== '(none)' ? move : null;
}

/** A search report with a score and a line of play. Other `info` lines (strings, currmove) are ignored. */
export function parseInfo(text: string): { rank: number; line: Line } | null {
  if (!text.startsWith('info ')) return null;
  const score = /\bscore (cp|mate) (-?\d+)/.exec(text);
  const move = /\bpv (\S+)/.exec(text)?.[1];
  if (!score || !move) return null;
  const rank = Number(/\bmultipv (\d+)/.exec(text)?.[1] ?? 1);
  const value = Number(score[2]);
  const line: Line =
    score[1] === 'cp'
      ? { move, cp: value }
      : {
          move,
          mate: value,
          cp: Math.sign(value) * (MATE_CP - Math.abs(value) * 2),
        };
  return { rank, line };
}
