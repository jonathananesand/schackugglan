import type { Engine } from './engine';
import type { Level } from './levels';
import type { Rng } from './rng';

/**
 * The move the opponent plays at this level, in UCI notation (`e2e4`, `e7e8q`).
 *
 * It takes the engine's best line, except that with the level's mistake chance it plays a
 * different candidate instead: one the engine itself thinks is playable (within the level's
 * window of the best), never a random legal move. Throws what the engine throws.
 */
export async function chooseMove(
  engine: Engine,
  fen: string,
  level: Level,
  rng: Rng,
): Promise<string> {
  const lines = await engine.candidates(fen, {
    depth: level.depth,
    movetimeMs: level.movetimeMs,
    multiPv: level.multiPv,
  });
  const [best, ...others] = lines;
  if (!best) throw new Error('The engine found no move to play');
  if (others.length === 0 || rng() >= level.mistakeChance) return best.move;

  const plausible = others.filter((line) => best.cp - line.cp <= level.mistakeWindowCp);
  const pool = plausible.length > 0 ? plausible : [others[0]!];
  return pool[Math.floor(rng() * pool.length)]!.move;
}
