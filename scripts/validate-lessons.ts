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

function uciOf(move: Move): string {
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
  const playedBy = (move: Move) => `${move.from}${move.to}`;
  const acceptedSquares = new Set(moves.map(playedBy));
  switch (exercise.goal) {
    case 'findMove':
      break;
    case 'captureFree': {
      const free = freeCaptures(exercise.fen, side);
      const freeSquares = new Set(free.map((move) => `${move.from}${move.to}`));
      for (const move of moves) {
        if (!freeSquares.has(playedBy(move))) {
          problems.push(`${uciOf(move)} is not a free capture`);
        }
      }
      for (const square of freeSquares) {
        if (!acceptedSquares.has(square)) {
          problems.push(`${square} is a free capture in this position but is not accepted`);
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
      const checks = new Set(
        checksAvailable(exercise.fen, side).map((move) => `${move.from}${move.to}`),
      );
      for (const move of moves) {
        if (!checks.has(playedBy(move))) problems.push(`${uciOf(move)} does not give check`);
      }
      for (const square of checks) {
        if (!acceptedSquares.has(square)) {
          problems.push(`${square} gives check in this position but is not accepted`);
        }
      }
      break;
    }
    case 'mateIn1': {
      const mates = new Set(mateInOne(exercise.fen, side).map((move) => `${move.from}${move.to}`));
      for (const move of moves) {
        if (!mates.has(playedBy(move))) problems.push(`${uciOf(move)} is not mate`);
      }
      for (const square of mates) {
        if (!acceptedSquares.has(square)) {
          problems.push(`${square} is a mating move in this position but is not accepted`);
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
  }
  return problems;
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
