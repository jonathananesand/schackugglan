// Checks every exercise in src/content: legal FEN, accepted moves legal, the goal really reached
// by the accepted moves, the texts present in Swedish and English, and unique ids.
//
//   npm run validate:lessons
//
// Exit code 1 if anything is wrong. Bad data should fail CI, not a child.
import { fileURLToPath } from 'node:url';
import { Chess, type Move } from 'chess.js';
import {
  checksAvailable,
  freeCaptures,
  hangingPieces,
  mateInOne,
  type Side,
} from '../src/chess/detectors';
import { mateInTwo } from '../src/chess/detectors/mate-in-two';
import { mateDefences, parryingMoves, threatsAgainst } from '../src/chess/detectors/threats';
import type { MoveSquares } from '../src/chess/detectors/types';
import { stages } from '../src/content/stages';
import { GOALS, type Exercise, type Stage } from '../src/content/types';
import en from '../src/i18n/en.json';
import sv from '../src/i18n/sv.json';

type Tree = { [key: string]: string | Tree };

export interface Translations {
  sv: Tree;
  en: Tree;
}

/** One thing wrong in the content. `where` is the id of the stage, lesson or exercise. */
export interface Problem {
  where: string;
  message: string;
}

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

function hasText(tree: Tree, key: string): boolean {
  let node: string | Tree | undefined = tree;
  for (const part of key.split('.')) {
    if (typeof node !== 'object') return false;
    node = node[part];
  }
  return typeof node === 'string' && node.trim() !== '';
}

/** The move in UCI form, the promotion piece included: e7e8q and e7e8n are different moves. */
function uciOf(move: Pick<Move, 'from' | 'to' | 'promotion'>): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** The position, or why it cannot be used: not a FEN, or the side not to move is in check. */
function loadPosition(fen: string): { game: Chess } | { error: string } {
  let game: Chess;
  try {
    game = new Chess(fen);
  } catch {
    return { error: `not a legal FEN: ${fen}` };
  }
  const waiting = game.turn() === 'w' ? 'b' : 'w';
  const king = game
    .board()
    .flat()
    .find((piece) => piece?.type === 'k' && piece.color === waiting);
  if (king && game.isAttacked(king.square, game.turn())) {
    return { error: `not a legal FEN, the side that is not to move is in check: ${fen}` };
  }
  return { game };
}

/** Problems with the accepted moves reaching the goal. The moves are known to be legal. */
function goalProblems(exercise: Exercise, game: Chess, moves: Move[]): string[] {
  const side: Side = game.turn() === 'w' ? 'white' : 'black';
  const problems: string[] = [];
  const accepted = new Set(moves.map(uciOf));
  switch (exercise.goal) {
    case 'findMove':
      break;
    case 'captureFree': {
      const free = freeCaptures(exercise.fen, side);
      const freeMoves = new Set(free.map(uciOf));
      for (const move of moves) {
        if (!freeMoves.has(uciOf(move))) problems.push(`${uciOf(move)} is not a free capture`);
      }
      for (const uci of freeMoves) {
        if (!accepted.has(uci)) {
          problems.push(`${uci} is a free capture in this position but is not accepted`);
        }
      }
      break;
    }
    case 'escapeAttack': {
      if (hangingPieces(exercise.fen, side).length === 0) {
        problems.push('nothing of the side to move is attacked, so there is nothing to escape');
      }
      for (const move of moves) {
        const after = new Chess(exercise.fen);
        after.move(move);
        if (hangingPieces(after.fen(), side).length > 0) {
          problems.push(`${uciOf(move)} still leaves a piece that can be taken for free`);
        }
      }
      break;
    }
    case 'giveCheck': {
      const checks = new Set(checksAvailable(exercise.fen, side).map(uciOf));
      for (const move of moves) {
        if (!checks.has(uciOf(move))) problems.push(`${uciOf(move)} does not give check`);
      }
      for (const uci of checks) {
        if (!accepted.has(uci)) {
          problems.push(`${uci} gives check in this position but is not accepted`);
        }
      }
      break;
    }
    case 'mateIn1': {
      const mates = new Set(mateInOne(exercise.fen, side).map(uciOf));
      for (const move of moves) {
        if (!mates.has(uciOf(move))) problems.push(`${uciOf(move)} is not mate`);
      }
      for (const uci of mates) {
        if (!accepted.has(uci)) {
          problems.push(`${uci} is a mating move in this position but is not accepted`);
        }
      }
      break;
    }
    case 'stalemateOrMate': {
      for (const move of moves) {
        const after = new Chess(exercise.fen);
        after.move(move);
        if (!after.isCheckmate() && !after.isStalemate()) {
          problems.push(`${uciOf(move)} is neither mate nor stalemate`);
        }
      }
      break;
    }
    case 'parryThreat':
      problems.push(...parryThreatProblems(exercise.fen, side, game, moves));
      break;
    case 'defendMate':
      problems.push(...defendMateProblems(exercise.fen, side, game, moves));
      break;
    case 'mateIn2':
      problems.push(...mateIn2Problems(exercise.fen, side, moves));
      break;
  }
  return problems;
}

// ---- Stage 4 goals (T32): parryThreat, defendMate, mateIn2 ----

/**
 * Problems of an accepted set against the complete set of moves that reach the goal: an accepted
 * move that does not reach it, and a move that reaches it but is not accepted. `notGood` and
 * `notAccepted` build the messages from the move in UCI.
 */
function setProblems(
  moves: Move[],
  good: MoveSquares[],
  notGood: (uci: string) => string,
  notAccepted: (uci: string) => string,
): string[] {
  const goodSet = new Set(good.map(uciOf));
  const accepted = new Set(moves.map(uciOf));
  return [
    ...[...accepted].filter((uci) => !goodSet.has(uci)).map(notGood),
    ...[...goodSet].filter((uci) => !accepted.has(uci)).map(notAccepted),
  ];
}

const IN_CHECK = 'the side to move is in check, so this is a different exercise (escape the check)';

function parryThreatProblems(fen: string, side: Side, game: Chess, moves: Move[]): string[] {
  if (game.inCheck()) return [IN_CHECK];
  const threats = threatsAgainst(fen, side);
  if (threats.hanging.length === 0 && threats.mates.length === 0) {
    return ['there is no threat against the side to move, so there is nothing to parry'];
  }
  return setProblems(
    moves,
    parryingMoves(fen, side),
    (uci) => {
      const after = new Chess(fen);
      after.move(moves.find((move) => uciOf(move) === uci)!);
      const left = threatsAgainst(after.fen(), side);
      const reasons = [
        ...(left.hanging.length > 0 ? ['a piece can still be taken for free'] : []),
        ...(left.mates.length > 0 ? ['the opponent can still give mate in 1'] : []),
      ];
      return `${uci} does not parry the threat: ${reasons.join(' and ')}`;
    },
    (uci) => `${uci} parries the threat but is not accepted`,
  );
}

function defendMateProblems(fen: string, side: Side, game: Chess, moves: Move[]): string[] {
  if (game.inCheck()) return [IN_CHECK];
  if (threatsAgainst(fen, side).mates.length === 0) {
    return ['the opponent has no mate in 1, so there is no mate to stop'];
  }
  return setProblems(
    moves,
    mateDefences(fen, side),
    (uci) => `${uci} does not stop the mate`,
    (uci) => `${uci} stops the mate but is not accepted`,
  );
}

function mateIn2Problems(fen: string, side: Side, moves: Move[]): string[] {
  return setProblems(
    moves,
    mateInTwo(fen, side),
    (uci) => `${uci} does not force mate in 2`,
    (uci) => `${uci} forces mate in 2 or sooner but is not accepted`,
  );
}

function exerciseProblems(exercise: Exercise): string[] {
  if (!GOALS.includes(exercise.goal)) return [`unknown goal ${exercise.goal}`];
  const position = loadPosition(exercise.fen);
  if ('error' in position) return [position.error];
  const { game } = position;

  const problems: string[] = [];
  if (exercise.acceptedMoves.length === 0) problems.push('no accepted moves');
  const legal = game.moves({ verbose: true });
  const moves: Move[] = [];
  const seen = new Set<string>();
  for (const text of exercise.acceptedMoves) {
    if (!UCI.test(text)) {
      problems.push(`${text} is not a move in UCI form such as e2e4 or e7e8q`);
      continue;
    }
    if (seen.has(text)) problems.push(`${text} is listed twice`);
    seen.add(text);
    const move = legal.find((candidate) => uciOf(candidate) === text);
    if (move) moves.push(move);
    else problems.push(`${text} is not legal in this position`);
  }
  // A goal can only be judged when every accepted move could be played.
  if (moves.length === exercise.acceptedMoves.length && moves.length > 0) {
    problems.push(...goalProblems(exercise, game, moves));
  }
  return problems;
}

/** Every problem in `stages`, in the order they are found. Empty when the content is good. */
export function validateStages(stages: Stage[], translations: Translations): Problem[] {
  const problems: Problem[] = [];
  const report = (where: string, message: string) => problems.push({ where, message });
  const checkKey = (where: string, key: string) => {
    for (const language of ['sv', 'en'] as const) {
      if (!hasText(translations[language], key)) {
        report(where, `i18n key ${key} is missing in ${language}`);
      }
    }
  };
  const ids = { stage: new Set<string>(), lesson: new Set<string>(), exercise: new Set<string>() };
  const checkId = (kind: keyof typeof ids, id: string) => {
    if (ids[kind].has(id)) report(id, `duplicate ${kind} id ${id}`);
    ids[kind].add(id);
  };

  for (const stage of stages) {
    checkId('stage', stage.id);
    checkKey(stage.id, stage.titleKey);
    for (const lesson of stage.lessons) {
      checkId('lesson', lesson.id);
      checkKey(lesson.id, lesson.titleKey);
      for (const exercise of lesson.exercises) {
        checkId('exercise', exercise.id);
        checkKey(exercise.id, exercise.promptKey);
        for (const message of exerciseProblems(exercise)) report(exercise.id, message);
      }
    }
  }
  return problems;
}

function main() {
  const problems = validateStages(stages, { sv, en });
  const lessons = stages.flatMap((stage) => stage.lessons);
  const exercises = lessons.flatMap((lesson) => lesson.exercises);
  if (problems.length === 0) {
    console.log(
      `validate:lessons: ${stages.length} stages, ${lessons.length} lessons, ${exercises.length} exercises, all good`,
    );
    return;
  }
  for (const problem of problems) console.error(`${problem.where}: ${problem.message}`);
  console.error(`validate:lessons: ${problems.length} problem(s)`);
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
