import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { fenAfter, isPromotion, positionInfo } from '../../chess/moves';
import { BackButton } from '../../components/BackButton';
import { Button } from '../../components/Button';
import { cx } from '../../components/cx';
import { Owl } from '../../components/Owl';
import type { Exercise, Lesson } from '../../content/types';
import type { Engine, Line } from '../../engine/engine';
import { CoachCorner } from '../coach/CoachCorner';
import { EarnedStickers } from '../stickers/EarnedStickers';
import type { StickerId } from '../stickers/sticker-ids';
import { useHints } from '../coach/useHints';
import { Board, type BoardMarks } from '../play/board/Board';
import type { PromotionPiece } from '../play/game-store';
import { PromotionDialog } from '../play/PromotionDialog';
import {
  currentExercise,
  lessonResult,
  next,
  startLesson,
  submitMove,
  type LessonResult,
  type LessonState,
} from './lesson-state';
import { moodForLesson } from './lesson-mood';

/** What `onComplete` gets: the result of a lesson that counts as completed. */
export interface LessonCompletion extends LessonResult {
  lessonId: string;
}

export interface LessonRunnerProps {
  lesson: Lesson;
  /**
   * Called once each time the child finishes the lesson with about 80 percent solved at the first
   * try (`passed`). Not called for a lesson that has to be done again: that is not a failure, just
   * not completed yet.
   */
  onComplete?: (completion: LessonCompletion) => void;
  /** Where the back arrow and "Klart" lead. */
  leaveTo?: string;
  /** The stickers this lesson has just earned, for the end screen to show. Empty or none: nothing is shown. */
  earnedStickers?: readonly StickerId[];
}

/**
 * An engine that answers a hint from the lesson itself: the moves the exercise accepts. A hint
 * then never needs Stockfish, and it never suggests a move that the exercise would not take.
 */
function answerEngine(exercise: Exercise): Engine {
  const lines: Line[] = exercise.acceptedMoves.map((move) => ({ move, cp: 0 }));
  return {
    init: () => Promise.resolve(),
    bestMove: () => Promise.resolve(exercise.acceptedMoves[0] ?? ''),
    candidates: () => Promise.resolve(lines),
    evaluate: () => Promise.resolve({ cp: 0 }),
    dispose: () => {},
  };
}

/** Progress as dots, filled for what is done. Never a score. */
function Progress({ state }: { state: LessonState }) {
  const { t } = useTranslation();
  const current = Math.min(state.index + 1, state.total);
  const done = state.phase === 'solved' ? state.index + 1 : state.index;
  return (
    <div
      role="img"
      aria-label={t('lessons.progress', { current, total: state.total })}
      className="order-first flex h-12 items-center justify-center gap-2 landscape:order-none landscape:h-8"
    >
      {Array.from({ length: state.total }, (_, i) => (
        <span
          key={i}
          className={cx(
            'size-3.5 rounded-full border-2',
            i < done ? 'border-primary bg-primary' : 'border-ink',
            i === state.index && i >= done && 'bg-accent',
          )}
        />
      ))}
    </div>
  );
}

/** One lesson, exercise by exercise, on the board. See `lesson-state.ts` for the rules. */
export function LessonRunner({
  lesson,
  onComplete,
  leaveTo = '/',
  earnedStickers = [],
}: LessonRunnerProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [state, setState] = useState(() => startLesson(lesson));
  // The move the child made, to show on the board once it is solved.
  const [played, setPlayed] = useState<{ from: string; to: string; fen: string } | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  // Changes with every move that is taken back off the board, and so puts the pieces back.
  const [boardResets, setBoardResets] = useState(0);
  // Identifies the exercise (and the run) for the hints: a new one starts again from tier 1.
  const [hintKey, setHintKey] = useState(() => ({}));
  const nextButton = useRef<HTMLButtonElement>(null);
  // Whether the move was shown (the last tier of the hint) for this exercise. Closing the hint does
  // not take it back, so it is kept here and not read from the hint on the screen.
  const answerShown = useRef(false);

  const finished = state.phase === 'finished';
  const exercise = finished ? null : currentExercise(state, lesson);
  const fen = exercise?.fen ?? '';
  const turn = exercise ? positionInfo(fen).turn : 'white';
  const solved = state.phase === 'solved';

  const getEngine = useCallback(
    () => Promise.resolve(answerEngine(exercise ?? lesson.exercises[0]!)),
    [exercise, lesson.exercises],
  );
  const hints = useHints({
    fen,
    side: turn,
    resetKey: hintKey,
    enabled: exercise !== null && !solved && pending === null,
    getEngine,
  });
  const { hint } = hints;
  const moveShown = hint?.move !== undefined;
  useEffect(() => {
    if (moveShown) answerShown.current = true;
  }, [moveShown]);
  const mood = moodForLesson({
    phase: state.phase,
    passed: finished && lessonResult(state).passed,
    hintShown: hint !== null,
  });

  // The "Nästa" button is where the child's attention goes next: a keyboard user finds it there.
  useEffect(() => {
    if (solved) nextButton.current?.focus();
  }, [solved]);

  const marks = useMemo<BoardMarks | undefined>(() => {
    if (!exercise || solved) return undefined;
    if (hint?.move) return { move: [hint.move.from, hint.move.to] };
    if (hint && hint.squares.length > 0) return { squares: hint.squares };
    return exercise.highlights?.length ? { squares: exercise.highlights } : undefined;
  }, [exercise, solved, hint]);

  function answer(from: string, to: string, promotion?: PromotionPiece) {
    if (!exercise) return;
    const uci = from + to + (promotion ?? '');
    const after = submitMove(state, lesson, uci, { answerShown: answerShown.current });
    setState(after);
    if (after.phase === 'solved') {
      // The hint has done its work; the owl says "Bra gjort!" instead.
      hints.dismiss();
      setPlayed({ from, to, fen: fenAfter(fen, uci) ?? fen });
    } else {
      // The piece the child moved goes back where it was.
      setBoardResets((n) => n + 1);
    }
  }

  function onBoardMove(from: string, to: string) {
    if (!exercise) return;
    if (isPromotion(fen, from as never, to as never)) setPending({ from, to });
    else answer(from, to);
  }

  function choosePiece(piece: PromotionPiece) {
    if (pending) answer(pending.from, pending.to, piece);
    setPending(null);
  }

  function goOn() {
    const after = next(state, lesson);
    setState(after);
    setPlayed(null);
    setHintKey({});
    answerShown.current = false;
    if (after.phase === 'finished') {
      const result = lessonResult(after);
      if (result.passed) onComplete?.({ lessonId: lesson.id, ...result });
    }
  }

  function startOver() {
    setState(startLesson(lesson));
    setPlayed(null);
    setHintKey({});
    answerShown.current = false;
  }

  if (finished) {
    const result = lessonResult(state);
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4 text-center">
        <BackButton to={leaveTo} className="absolute top-2 left-2 z-10" />
        <h1 className="sr-only">{t(lesson.titleKey as 'common.close')}</h1>
        <Owl mood={mood} className="size-32" />
        {result.passed ? (
          <>
            <h2 className="font-display text-3xl font-extrabold">{t('lessons.done.title')}</h2>
            <p className="max-w-sm text-lg">
              {t('lessons.done.body', { correct: result.correct, total: result.total })}
            </p>
            <EarnedStickers ids={earnedStickers} />
            <div className="flex w-full max-w-sm flex-col gap-3">
              <Button size="lg" onClick={() => void navigate(leaveTo)}>
                {t('lessons.done.leave')}
              </Button>
              <Button size="lg" variant="secondary" onClick={startOver}>
                {t('lessons.done.again')}
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-display text-3xl font-extrabold">{t('lessons.almost.title')}</h2>
            <p className="max-w-sm text-lg">{t('lessons.almost.body')}</p>
            <div className="flex w-full max-w-sm flex-col gap-3">
              <Button size="lg" onClick={startOver}>
                {t('lessons.almost.again')}
              </Button>
            </div>
          </>
        )}
      </main>
    );
  }

  const prompt = t(exercise!.promptKey as 'common.close');
  const notice =
    state.phase === 'retry'
      ? `${t('lessons.tryAgain')} ${prompt}`
      : solved
        ? t('lessons.solved')
        : undefined;
  const last = state.index === state.total - 1;

  return (
    <main
      className={cx(
        'flex min-h-dvh flex-col items-center justify-center gap-2 p-(--pad) [--bar-h:0px] [--coach-h:20rem] [--pad:0.5rem] sm:[--pad:1rem]',
        'landscape:flex-row landscape:gap-8 landscape:[--coach-h:0px] landscape:[--coach-w:17rem]',
      )}
    >
      <BackButton to={leaveTo} className="absolute top-2 left-2 z-10" />
      <h1 className="sr-only">{t(lesson.titleKey as 'common.close')}</h1>
      <div className="board-column flex shrink-0 flex-col">
        <Board
          label={t('play.boardLabel')}
          className="w-full"
          fen={played?.fen ?? fen}
          orientation={turn}
          movableColor={solved || pending ? 'none' : turn}
          lastMove={played ? [played.from, played.to] : undefined}
          marks={marks}
          resetKey={boardResets}
          onMove={onBoardMove}
        />
      </div>

      {/* Upright, the progress goes above the board and the owl below it. In landscape they are one column beside it. */}
      <div className="contents landscape:flex landscape:w-60 landscape:flex-col landscape:gap-1">
        <Progress state={state} />
        <CoachCorner
          fen={fen}
          mood={mood}
          line={prompt}
          notice={notice ? { text: notice } : undefined}
          hints={hints}
          available={!solved && pending === null}
        />
        {/* Always there, so that the owl and the board do not jump; hidden until there is a next step. */}
        <Button
          ref={nextButton}
          size="md"
          onClick={goOn}
          // visibility keeps its room and takes it out of the tab order and the screen reader's reach.
          style={{ visibility: solved ? 'visible' : 'hidden' }}
          className="w-full max-w-lg landscape:max-w-none"
        >
          {last ? t('lessons.finish') : t('lessons.next')}
        </Button>
      </div>

      <PromotionDialog
        open={pending !== null}
        onChoose={choosePiece}
        onCancel={() => {
          setPending(null);
          setBoardResets((n) => n + 1);
        }}
      />
    </main>
  );
}
