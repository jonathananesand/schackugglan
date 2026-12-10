import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { validateStages } from '../../../scripts/validate-lessons';
import { freeCaptures } from '../../chess/detectors';
import { promotingMoves, raceWinningMoves } from '../../chess/detectors/promotion';
import { passedPawns, promotionThreatened, stoppingMoves } from '../../chess/detectors/stop-pawn';
import { getHint } from '../../features/coach/hints';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { Exercise } from '../types';
import { stage5 } from './index';

const exercises = stage5.lessons.flatMap((lesson) => lesson.exercises);

const sideOf = (fen: string) => (new Chess(fen).turn() === 'w' ? 'white' : 'black');

function piecesIn(fen: string): number {
  return fen.split(' ')[0]!.replace(/[\d/]/g, '').length;
}

function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

const sorted = (moves: string[]) => [...moves].sort();
const byGoal = (goal: Exercise['goal']) => exercises.filter((exercise) => exercise.goal === goal);
const lessonExercises = (n: number) => stage5.lessons[n - 1]!.exercises;
const legalMoves = (fen: string) => new Chess(fen).moves({ verbose: true });
const pawnMoves = (fen: string) => legalMoves(fen).filter((move) => move.piece === 'p');

/** True if, after `uci`, the side that did not move can capture on the square the piece went to. */
function canBeTaken(fen: string, uci: string): boolean {
  const game = new Chess(fen);
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
  return game.moves({ verbose: true }).some((reply) => reply.to === move.to && reply.captured);
}

describe('stage 5: shape', () => {
  it('is the stage "stage5" with eight lessons, stage5-01 to stage5-08', () => {
    expect(stage5.id).toBe('stage5');
    expect(stage5.lessons.map((lesson) => lesson.id)).toEqual(
      Array.from({ length: 8 }, (_, i) => `stage5-0${i + 1}`),
    );
  });

  it('has five exercises in every lesson, named after the lesson', () => {
    for (const lesson of stage5.lessons) {
      expect(lesson.exercises).toHaveLength(5);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.id).toBe(`${lesson.id}-${i + 1}`);
      });
    }
  });

  it('keeps every text under lessons.stage5', () => {
    expect(stage5.titleKey).toBe('lessons.stage5.title');
    for (const lesson of stage5.lessons) {
      const number = lesson.id.slice(-2);
      expect(lesson.titleKey).toBe(`lessons.stage5.l${number}.title`);
      lesson.exercises.forEach((exercise, i) => {
        expect(exercise.promptKey).toBe(`lessons.stage5.l${number}.p${i + 1}`);
      });
    }
  });

  it('has unique exercise ids and no position twice', () => {
    expect(new Set(exercises.map((exercise) => exercise.id)).size).toBe(exercises.length);
    const boards = exercises.map((exercise) => exercise.fen.split(' ').slice(0, 2).join(' '));
    expect(new Set(boards).size).toBe(boards.length);
  });

  it('keeps the boards small: never more than 8 pieces, 6 or fewer in lessons 1 to 2', () => {
    for (const exercise of exercises)
      expect(piecesIn(exercise.fen), exercise.id).toBeLessThanOrEqual(8);
    for (const exercise of [...lessonExercises(1), ...lessonExercises(2)]) {
      expect(piecesIn(exercise.fen), exercise.id).toBeLessThanOrEqual(6);
    }
  });

  it('has Black to move in at least a third of the exercises, and in every lesson', () => {
    const black = exercises.filter((exercise) => sideOf(exercise.fen) === 'black');
    expect(black.length).toBeGreaterThanOrEqual(Math.ceil(exercises.length / 3));
    for (const lesson of stage5.lessons) {
      expect(
        lesson.exercises.some((exercise) => sideOf(exercise.fen) === 'black'),
        lesson.id,
      ).toBe(true);
    }
  });

  it('says "Du spelar svart" in the prompt of every Black exercise, and only there', () => {
    const texts = sv.lessons.stage5 as unknown as Record<string, Record<string, string>>;
    for (const lesson of stage5.lessons) {
      lesson.exercises.forEach((exercise, i) => {
        const prompt = texts[`l${lesson.id.slice(-2)}`]![`p${i + 1}`]!;
        expect(/Du spelar svart/.test(prompt), exercise.id).toBe(sideOf(exercise.fen) === 'black');
      });
    }
  });

  it('never mentions a wrong move, and has the same keys in Swedish and English', () => {
    expect(JSON.stringify(sv.lessons.stage5)).not.toMatch(/\bfel\b/i);
    const keys = (value: unknown, path = ''): string[] =>
      typeof value === 'object' && value !== null
        ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${path}.${key}`))
        : [path];
    expect(keys(en.lessons.stage5)).toEqual(keys(sv.lessons.stage5));
  });

  it('is good content: the validator finds nothing, in Swedish and English', () => {
    expect(validateStages([stage5], { sv, en })).toEqual([]);
  });
});

describe('stage 5: lessons 1 and 2, what a pawn can do', () => {
  it('accepts every legal move of the pawn the prompt is about in lesson 1', () => {
    const [one, two, , , blocked] = lessonExercises(1);
    for (const exercise of [one!, two!, blocked!]) {
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(
        sorted(pawnMoves(exercise.fen).map(uciOf)),
      );
    }
    // The long first move: the prompt asks for two steps, so only that one.
    for (const exercise of [lessonExercises(1)[2]!, lessonExercises(1)[3]!]) {
      const double = pawnMoves(exercise.fen)
        .filter((move) => move.flags.includes('b'))
        .map(uciOf);
      expect(exercise.acceptedMoves, exercise.id).toEqual(double);
    }
  });

  it('has the blocked pawn in 1-5: one pawn cannot move, the other can, and the knight is in the way', () => {
    const exercise = lessonExercises(1)[4]!;
    const pawns = pawnMoves(exercise.fen);
    expect(new Set(pawns.map((move) => move.from))).toEqual(new Set(['a2']));
    const game = new Chess(exercise.fen);
    expect(game.get('e4')?.type).toBe('p');
    expect(game.get('e5')?.type).toBe('n');
  });

  it('accepts exactly the free captures in lesson 2, all of them made by the pawn', () => {
    for (const exercise of lessonExercises(2)) {
      expect(exercise.goal).toBe('captureFree');
      const free = freeCaptures(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(free));
      for (const uci of exercise.acceptedMoves) {
        expect(new Chess(exercise.fen).get(uci.slice(0, 2) as never)?.type, exercise.id).toBe('p');
      }
    }
  });

  it('puts a piece straight in front of the pawn in 2-4 and 2-5, which cannot be taken', () => {
    for (const exercise of [lessonExercises(2)[3]!, lessonExercises(2)[4]!]) {
      const move = exercise.acceptedMoves[0]!;
      const from = move.slice(0, 2);
      const ahead = `${from[0]}${Number(from[1]) + (sideOf(exercise.fen) === 'white' ? 1 : -1)}`;
      expect(new Chess(exercise.fen).get(ahead as never), exercise.id).toBeTruthy();
    }
  });
});

describe('stage 5: lessons 3 and 4, the passed pawn', () => {
  it('has exactly one passed pawn of the child in lesson 3 and accepts exactly its moves', () => {
    for (const exercise of lessonExercises(3)) {
      const side = sideOf(exercise.fen);
      const passed = passedPawns(exercise.fen, side);
      expect(passed, exercise.id).toHaveLength(1);
      const own = pawnMoves(exercise.fen);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(
        sorted(own.filter((move) => move.from === passed[0]).map(uciOf)),
      );
      // A pawn that is not passed can move too, so it is a real choice.
      expect(
        own.some((move) => move.from !== passed[0]),
        exercise.id,
      ).toBe(true);
    }
  });

  it('has an enemy pawn on a neighbouring file, not straight ahead, in lesson 3 exercises 3 and 4', () => {
    for (const exercise of [lessonExercises(3)[2]!, lessonExercises(3)[3]!]) {
      const game = new Chess(exercise.fen);
      const side = sideOf(exercise.fen);
      const notPassed = game
        .board()
        .flat()
        .filter((piece) => piece?.type === 'p' && piece.color === game.turn())
        .map((piece) => piece!.square)
        .filter((square) => !passedPawns(exercise.fen, side).includes(square));
      const enemy = game
        .board()
        .flat()
        .filter((piece) => piece?.type === 'p' && piece.color !== game.turn())
        .map((piece) => piece!.square);
      // Some pawn that is not passed has no enemy pawn on its own file, only on the next one.
      expect(
        notPassed.some((square) => enemy.every((other) => other[0] !== square[0])),
        exercise.id,
      ).toBe(true);
    }
  });

  it('accepts every step of the passed pawn in lesson 4 exercises 1 to 3', () => {
    for (const exercise of lessonExercises(4).slice(0, 3)) {
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(
        sorted(pawnMoves(exercise.fen).map(uciOf)),
      );
    }
  });

  it('accepts the pushes that cannot be taken and not the one that can, in lesson 4 exercises 4 and 5', () => {
    for (const exercise of lessonExercises(4).slice(3)) {
      const pushes = pawnMoves(exercise.fen).map(uciOf);
      const safe = pushes.filter((uci) => !canBeTaken(exercise.fen, uci));
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(safe));
      expect(safe.length, exercise.id).toBeLessThan(pushes.length);
      expect(passedPawns(exercise.fen, sideOf(exercise.fen)), exercise.id).toHaveLength(2);
    }
  });
});

describe('stage 5: lesson 5, promotion', () => {
  it('accepts exactly the queen promotions that stay, and every exercise can promote now', () => {
    for (const exercise of lessonExercises(5)) {
      expect(exercise.goal).toBe('promote');
      const set = promotingMoves(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
      expect(
        legalMoves(exercise.fen).some((move) => move.promotion),
        exercise.id,
      ).toBe(true);
      for (const uci of exercise.acceptedMoves) expect(uci.endsWith('q'), exercise.id).toBe(true);
    }
  });

  it('has a promotion that would be taken in 5-3 and 5-5, so only the capture is accepted', () => {
    for (const exercise of [lessonExercises(5)[2]!, lessonExercises(5)[4]!]) {
      const queenMoves = legalMoves(exercise.fen).filter((move) => move.promotion === 'q');
      expect(queenMoves.length, exercise.id).toBeGreaterThan(1);
      expect(exercise.acceptedMoves, exercise.id).toHaveLength(1);
      expect(
        legalMoves(exercise.fen).find((m) => uciOf(m) === exercise.acceptedMoves[0])?.captured,
      ).toBeTruthy();
    }
  });

  it('has three accepted promotions, two of them captures, in 5-4', () => {
    const exercise = lessonExercises(5)[3]!;
    expect(exercise.acceptedMoves).toHaveLength(3);
    const captures = legalMoves(exercise.fen).filter(
      (move) => exercise.acceptedMoves.includes(uciOf(move)) && move.captured,
    );
    expect(captures).toHaveLength(2);
  });
});

describe('stage 5: lessons 6 and 8, stop the pawn', () => {
  const stopExercises = [...lessonExercises(6), ...lessonExercises(8).slice(0, 3)];

  it('accepts exactly the moves after which the enemy cannot force a promotion', () => {
    expect(byGoal('stopPawn')).toHaveLength(8);
    for (const exercise of byGoal('stopPawn')) {
      const set = stoppingMoves(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
    }
  });

  it('has one passed enemy pawn that would promote, no check, no free capture and no promotion for the child', () => {
    for (const exercise of stopExercises) {
      const side = sideOf(exercise.fen);
      const enemy = side === 'white' ? 'black' : 'white';
      expect(passedPawns(exercise.fen, enemy), exercise.id).toHaveLength(1);
      expect(promotionThreatened(exercise.fen, side), exercise.id).toBe(true);
      expect(new Chess(exercise.fen).inCheck(), exercise.id).toBe(false);
      expect(promotingMoves(exercise.fen, side), exercise.id).toEqual([]);
    }
  });

  it('gives no check with any accepted move in lessons 6 and 8 (the answers are quiet)', () => {
    for (const exercise of stopExercises) {
      for (const uci of exercise.acceptedMoves) {
        const game = new Chess(exercise.fen);
        game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
        expect(game.isCheck(), `${exercise.id} ${uci}`).toBe(false);
      }
    }
  });

  it('marks the pawn to stop in every stopPawn exercise', () => {
    for (const exercise of byGoal('stopPawn')) {
      const enemy = sideOf(exercise.fen) === 'white' ? 'black' : 'white';
      expect(exercise.highlights, exercise.id).toEqual(passedPawns(exercise.fen, enemy));
    }
  });

  it('uses a bishop or knight to stop the pawn in lesson 6, and only kings in lesson 8', () => {
    for (const exercise of lessonExercises(6)) {
      const from = exercise.acceptedMoves[0]!.slice(0, 2);
      expect(['b', 'n']).toContain(new Chess(exercise.fen).get(from as never)?.type);
    }
    for (const exercise of lessonExercises(8)) {
      expect(piecesIn(exercise.fen), exercise.id).toBeLessThanOrEqual(4);
    }
  });
});

describe('stage 5: lesson 7 and the end of lesson 8, the race', () => {
  const races = [...lessonExercises(7), ...lessonExercises(8).slice(3)];

  it('accepts exactly the moves that win the race', () => {
    expect(byGoal('promote')).toHaveLength(12);
    for (const exercise of races) {
      expect(exercise.goal).toBe('promote');
      const set = raceWinningMoves(exercise.fen, sideOf(exercise.fen)).map(uciOf);
      expect(sorted(exercise.acceptedMoves), exercise.id).toEqual(sorted(set));
    }
  });

  it('has no pawn that can promote now in a race, and one accepted move', () => {
    for (const exercise of races) {
      expect(
        legalMoves(exercise.fen).some((move) => move.promotion),
        exercise.id,
      ).toBe(false);
      expect(exercise.acceptedMoves, exercise.id).toHaveLength(1);
    }
  });

  it('has one passed pawn for each side in lesson 7', () => {
    for (const exercise of lessonExercises(7)) {
      expect(passedPawns(exercise.fen, 'white'), exercise.id).toHaveLength(1);
      expect(passedPawns(exercise.fen, 'black'), exercise.id).toHaveLength(1);
    }
  });

  it('takes the other pawn with a rook in 7-5', () => {
    const exercise = lessonExercises(7)[4]!;
    const move = legalMoves(exercise.fen).find((m) => uciOf(m) === exercise.acceptedMoves[0])!;
    expect(move.piece).toBe('r');
    expect(move.captured).toBe('p');
  });
});

describe('stage 5: hints', () => {
  it('gives a first hint for every exercise', async () => {
    for (const exercise of exercises) {
      const hint = await getHint(exercise.fen, sideOf(exercise.fen), 1, null as never);
      expect(hint.messageKey, exercise.id).toEqual(expect.any(String));
    }
  });
});
