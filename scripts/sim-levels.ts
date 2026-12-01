// Plays the five levels against a scripted weak opponent and against each other, with the real
// Stockfish and the real move chooser, and checks the strength criteria in SPEC.md.
//
//   npm run sim:levels                  # 50 games per matchup, about 10 to 20 minutes
//   npm run sim:levels -- --games 10    # a quick look
//   npm run sim:levels -- --concurrency 2 --seed 7
//   npm run sim:levels -- --levels 1,2  # only these levels (and the matchups between them)
//
// Exit code 1 if a criterion fails. The thresholds are all in THRESHOLDS below.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';
import { chooseMove } from '../src/engine/choose-move';
import { createEngine, type UciTransportFactory } from '../src/engine/engine';
import { LEVELS, type Level } from '../src/engine/levels';
import { seededRng, type Rng } from '../src/engine/rng';

/** Every pass/fail bound in one place. See "Success Criteria" in SPEC.md. */
const THRESHOLDS = {
  /** Level 1 against the scripted weak opponent: share of games it loses or draws. */
  level1MinLossOrDrawRate: 0.4,
  /** Level 1: share of its turns after which it leaves a piece en prise. */
  level1MinEnPriseRate: 0.3,
  /** A stronger level must score more than this against the next weaker one (win = 1, draw = 0.5). */
  strongerMinScore: 0.5,
  /** A game still going after this many plies (50 moves each, a long game for a child) is called a draw. */
  maxPlies: 100,
};

const STOCKFISH = fileURLToPath(
  new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.js', import.meta.url),
);

/** Stockfish as a child process of Node: UCI over stdin and stdout, the way the package documents. */
const nodeTransport: UciTransportFactory = ({ onLine, onError }) => {
  const child = spawn(process.execPath, [STOCKFISH], { stdio: ['pipe', 'pipe', 'ignore'] });
  let buffer = '';
  child.stdout.on('data', (chunk: Buffer) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) onLine(line.trim());
  });
  child.on('error', (error) => onError(error.message));
  child.on('exit', (code, signal) => {
    if (signal === null && code !== 0) onError(`Stockfish exited with code ${code}`);
  });
  return {
    send: (command) => child.stdin.write(`${command}\n`),
    terminate: () => child.kill(),
  };
};

type Player = (game: Chess) => Promise<string>;
interface Outcome {
  /** 1 if White won, 0 if Black won, 0.5 for a draw. */
  whiteScore: number;
  plies: number;
  /** For each side, how many of its turns left one of its pieces en prise. */
  enPrise: Record<Color, number>;
  turns: Record<Color, number>;
}

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** True if the side to move can win material with a capture: the victim is loose or worth more than the capturer. */
function opponentCanWinMaterial(game: Chess, victimSide: Color): boolean {
  return game.moves({ verbose: true }).some((move: Move) => {
    if (!move.captured) return false;
    const defended = game.isAttacked(move.to, victimSide);
    const gain = VALUE[move.captured] - (defended ? VALUE[move.piece] : 0);
    return gain > 0;
  });
}

/** The scripted weak opponent from the spec: random legal moves, but it takes an undefended piece when it can. */
function weakOpponent(rng: Rng): Player {
  return async (game) => {
    const moves = game.moves({ verbose: true });
    const free = moves.filter(
      (move) => move.captured && !game.isAttacked(move.to, game.turn() === 'w' ? 'b' : 'w'),
    );
    const pool = free.length > 0 ? free : moves;
    const pick = pool[Math.floor(rng() * pool.length)]!;
    return pick.from + pick.to + (pick.promotion ?? '');
  };
}

function enginePlayer(level: Level, rng: Rng): { player: Player; stop: () => void } {
  const engine = createEngine({ createTransport: nodeTransport, timeoutMs: 60_000 });
  return {
    player: (game) => chooseMove(engine, game.fen(), level, rng),
    stop: () => engine.dispose(),
  };
}

async function playGame(white: Player, black: Player): Promise<Outcome> {
  const game = new Chess();
  const enPrise = { w: 0, b: 0 };
  const turns = { w: 0, b: 0 };
  while (!game.isGameOver() && game.history().length < THRESHOLDS.maxPlies) {
    const mover = game.turn();
    const uci = await (mover === 'w' ? white : black)(game);
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4) || undefined });
    turns[mover] += 1;
    if (!game.isGameOver() && opponentCanWinMaterial(game, mover)) enPrise[mover] += 1;
  }
  const whiteScore = game.isCheckmate() ? (game.turn() === 'b' ? 1 : 0) : 0.5;
  return { whiteScore, plies: game.history().length, enPrise, turns };
}

/** Runs `tasks` with at most `limit` at a time, keeping the results in order. */
async function pool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, async () => {
      while (next < tasks.length) {
        const index = next++;
        results[index] = await tasks[index]!();
      }
    }),
  );
  return results;
}

interface Tally {
  wins: number;
  draws: number;
  losses: number;
  /** Score for the first player: wins plus half the draws, as a share of the games. */
  score: number;
  enPrisePerTurn: number;
  averagePlies: number;
}

/** `games` games of A against B, A playing White in every other one. `b` is a level or the weak opponent. */
async function match(
  a: Level,
  b: Level | 'weak',
  games: number,
  seed: number,
  concurrency: number,
): Promise<Tally> {
  const outcomes = await pool(
    Array.from({ length: games }, (_, i) => async () => {
      const rng = seededRng(seed + i * 7919);
      const first = enginePlayer(a, rng);
      const second =
        b === 'weak' ? { player: weakOpponent(rng), stop: () => {} } : enginePlayer(b, rng);
      const aIsWhite = i % 2 === 0;
      try {
        const outcome = await playGame(
          aIsWhite ? first.player : second.player,
          aIsWhite ? second.player : first.player,
        );
        return { outcome, aIsWhite };
      } finally {
        first.stop();
        second.stop();
      }
    }),
    concurrency,
  );

  const tally: Tally = {
    wins: 0,
    draws: 0,
    losses: 0,
    score: 0,
    enPrisePerTurn: 0,
    averagePlies: 0,
  };
  let enPrise = 0;
  let turns = 0;
  for (const { outcome, aIsWhite } of outcomes) {
    const score = aIsWhite ? outcome.whiteScore : 1 - outcome.whiteScore;
    if (score === 1) tally.wins += 1;
    else if (score === 0) tally.losses += 1;
    else tally.draws += 1;
    tally.score += score;
    const side: Color = aIsWhite ? 'w' : 'b';
    enPrise += outcome.enPrise[side];
    turns += outcome.turns[side];
    tally.averagePlies += outcome.plies;
  }
  tally.score /= games;
  tally.averagePlies /= games;
  tally.enPrisePerTurn = turns === 0 ? 0 : enPrise / turns;
  return tally;
}

function numberArg(name: string, fallback: number): number {
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? Number(process.argv[index + 1]) : NaN;
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** `--levels 1,2` limits the run to those levels, for tuning one at a time. */
function wantedLevels(): Set<number> {
  const index = process.argv.indexOf('--levels');
  const ids = index >= 0 ? (process.argv[index + 1] ?? '').split(',').map(Number) : [];
  return new Set(ids.length > 0 ? ids : LEVELS.map((level) => level.id));
}

const pct = (value: number) => `${Math.round(value * 100)}%`;
const label = (a: Level | 'weak') => (a === 'weak' ? 'weak opponent' : `level ${a.id}`);
const results: { name: string; pass: boolean; detail: string }[] = [];
const check = (name: string, pass: boolean, detail: string) => results.push({ name, pass, detail });

async function main() {
  const games = numberArg('games', 50);
  const seed = numberArg('seed', 1);
  const concurrency = numberArg(
    'concurrency',
    Math.max(1, Math.min(4, availableParallelism() - 1)),
  );
  console.log(`${games} games per matchup, ${concurrency} at a time, seed ${seed}\n`);

  const wanted = wantedLevels();
  const vsWeak = new Map<number, Tally>();
  for (const level of LEVELS.filter((l) => wanted.has(l.id))) {
    const tally = await match(level, 'weak', games, seed, concurrency);
    vsWeak.set(level.id, tally);
    console.log(
      `${label(level)} vs ${label('weak')}: +${tally.wins} =${tally.draws} -${tally.losses}` +
        `  score ${pct(tally.score)}  en prise ${pct(tally.enPrisePerTurn)} of turns` +
        `  ${Math.round(tally.averagePlies)} plies`,
    );
  }

  const adjacent: { stronger: Level; tally: Tally }[] = [];
  for (let i = 1; i < LEVELS.length; i++) {
    const [weaker, stronger] = [LEVELS[i - 1]!, LEVELS[i]!];
    if (!wanted.has(weaker.id) || !wanted.has(stronger.id)) continue;
    const tally = await match(stronger, weaker, games, seed + 1000, concurrency);
    adjacent.push({ stronger, tally });
    console.log(
      `${label(stronger)} vs ${label(weaker)}: +${tally.wins} =${tally.draws} -${tally.losses}` +
        `  score ${pct(tally.score)}`,
    );
  }

  const one = vsWeak.get(1);
  if (one) {
    const lossOrDraw = (one.losses + one.draws) / games;
    check(
      'level 1 loses or draws enough games to the weak opponent',
      lossOrDraw >= THRESHOLDS.level1MinLossOrDrawRate,
      `${pct(lossOrDraw)} (needs at least ${pct(THRESHOLDS.level1MinLossOrDrawRate)})`,
    );
    check(
      'level 1 leaves a piece en prise often enough',
      one.enPrisePerTurn >= THRESHOLDS.level1MinEnPriseRate,
      `${pct(one.enPrisePerTurn)} of turns (needs at least ${pct(THRESHOLDS.level1MinEnPriseRate)})`,
    );
  }
  for (const { stronger, tally } of adjacent) {
    check(
      `level ${stronger.id} is stronger than level ${stronger.id - 1}`,
      tally.score > THRESHOLDS.strongerMinScore,
      `scores ${pct(tally.score)} (needs more than ${pct(THRESHOLDS.strongerMinScore)})`,
    );
  }

  console.log('');
  for (const { name, pass, detail } of results) {
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
  }
  process.exitCode = results.every((r) => r.pass) ? 0 : 1;
}

await main();
