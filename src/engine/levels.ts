/**
 * The five opponents, weakest first. The names are animals (see `play.level.*` in the i18n files).
 *
 * Strength is not Stockfish's own Skill Level. That picks weak moves in ways nobody can predict
 * or tune, and level 1 must lose to a child in a way that feels natural. Instead the engine
 * searches the position shallowly (`depth`, capped by `movetimeMs`) and `chooseMove` decides, with
 * a known chance, to play a plausible but worse move instead. These numbers are provisional until
 * the strength simulation and a real child have played them.
 */
export interface Level {
  id: 1 | 2 | 3 | 4 | 5;
  /** Search depth in plies. A shallow search misses what is further ahead. */
  depth: number;
  /** The most time the engine gets for one move, so a slow tablet still answers. */
  movetimeMs: number;
  /** How many candidate moves the engine reports. */
  multiPv: number;
  /** Chance, per move, of playing a worse candidate instead of the best one. */
  mistakeChance: number;
  /** A mistake is picked among candidates at most this many centipawns worse than the best. */
  mistakeWindowCp: number;
}

export const LEVELS: readonly Level[] = [
  { id: 1, depth: 2, movetimeMs: 200, multiPv: 30, mistakeChance: 0.7, mistakeWindowCp: 1500 },
  { id: 2, depth: 3, movetimeMs: 300, multiPv: 4, mistakeChance: 0.3, mistakeWindowCp: 500 },
  { id: 3, depth: 5, movetimeMs: 400, multiPv: 3, mistakeChance: 0.15, mistakeWindowCp: 250 },
  { id: 4, depth: 8, movetimeMs: 600, multiPv: 3, mistakeChance: 0.05, mistakeWindowCp: 120 },
  { id: 5, depth: 12, movetimeMs: 1000, multiPv: 2, mistakeChance: 0, mistakeWindowCp: 50 },
];

export type LevelId = Level['id'];

export function levelById(id: LevelId): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0]!;
}
