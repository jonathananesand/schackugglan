import type { Engine, Line } from './engine';
import type { Level } from './levels';
import type { Rng } from './rng';

/**
 * The move the opponent plays at this level, in UCI notation (`e2e4`, `e7e8q`).
 *
 * It takes the engine's best line, except that with the level's mistake chance it plays a
 * different candidate instead: one the engine itself reported (within the level's window of
 * the best), never a random legal move. Worse-looking candidates are likelier, because that is
 * how a child blunders: the quiet alternatives are not the ones that get played. Throws what the engine throws.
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
  return pickByBadness(pool, best.cp, rng).move;
}

/** Keeps a quiet alternative possible (its weight is never 0) while a worse-looking move is far likelier. */
const WEIGHT_FLOOR_CP = 25;

/** A weighted random pick, weighted by how much worse than the best move each looks. */
function pickByBadness(pool: Line[], bestCp: number, rng: Rng): Line {
  const weights = pool.map((line) => bestCp - line.cp + WEIGHT_FLOOR_CP);
  let ticket = rng() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, line] of pool.entries()) {
    ticket -= weights[index]!;
    if (ticket < 0) return line;
  }
  return pool.at(-1)!;
}
