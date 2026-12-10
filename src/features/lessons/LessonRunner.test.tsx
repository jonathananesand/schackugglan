import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureLesson } from '../../content/fixtures';
import type { Lesson } from '../../content/types';
import i18n from '../../i18n';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import type { StickerId } from '../stickers/sticker-ids';
import { addFixtureTexts } from './lesson-content';
import { LessonRunner } from './LessonRunner';

// The board needs a real browser (chessground measures and animates). These tests are about the
// lesson: the mock keeps what the runner gives the board and lets a test "move a piece" on it.
const board = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
vi.mock('../play/board/Board', () => ({
  Board: (props: Record<string, unknown>) => {
    board.props = props;
    return <div data-testid="board" data-fen={String(props.fen)} />;
  },
}));

const [find, capture, escape, mate] = fixtureLesson.exercises;
// Three exercises: the move-a-pawn one, the free capture and the escape.
const lesson: Lesson = { ...fixtureLesson, exercises: [find!, capture!, escape!] };
const promoting: Lesson = {
  id: 'promote',
  titleKey: 'fixture.title',
  exercises: [
    {
      id: 'promote-1',
      fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1',
      goal: 'findMove',
      acceptedMoves: ['a7a8q'],
      promptKey: 'fixture.find',
    },
  ],
};

const FIND_RIGHT = ['e2', 'e4'] as const;
const CAPTURE_RIGHT = ['b2', 'd4'] as const;
const ESCAPE_RIGHT = ['d4', 'b5'] as const;

/** The child moves a piece on the board. */
function drag(from: string, to: string) {
  act(() => (board.props!.onMove as (from: string, to: string) => void)(from, to));
}

const onComplete = vi.fn();

function setup(lessonToRun: Lesson = lesson, earnedStickers: StickerId[] = []) {
  render(
    <MemoryRouter initialEntries={['/', '/lessons/x']} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route
          path="/lessons/x"
          element={
            <LessonRunner
              lesson={lessonToRun}
              onComplete={onComplete}
              leaveTo="/"
              earnedStickers={earnedStickers}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

/** Everything written on the screen, with a space between the pieces (textContent runs them together). */
function text(): string {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const pieces: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    pieces.push(node.textContent ?? '');
  }
  return pieces.join(' ');
}
const next = () => screen.getByRole('button', { name: /^(Nästa|Klar|Next|Done)$/ });

beforeEach(() => {
  addFixtureTexts();
  board.props = null;
  onComplete.mockReset();
});

describe('LessonRunner: one exercise', () => {
  it('asks the first exercise on the board, for the side to move', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Testlektion' })).toBeInTheDocument();
    expect(screen.getByText('Flytta en bonde.')).toBeInTheDocument();
    expect(board.props).toMatchObject({ fen: find!.fen, movableColor: 'white' });
    expect(board.props!.orientation).toBe('white');
    expect(screen.getByRole('img', { name: 'Uppgift 1 av 3' })).toBeInTheDocument();
  });

  it('turns the board round when it is black to move', () => {
    setup({ ...lesson, exercises: [escape!] });
    expect(board.props).toMatchObject({ orientation: 'black', movableColor: 'black' });
  });

  it('marks the squares the exercise points out', () => {
    setup({ ...lesson, exercises: [capture!] });
    expect(board.props!.marks).toEqual({ squares: ['d4'] });
  });

  it('shows the result of a right move, says so, and offers the next exercise', () => {
    setup();
    drag(...FIND_RIGHT);
    expect(screen.getByText('Bra gjort!')).toBeInTheDocument();
    expect(String(board.props!.fen)).toMatch(/4P3/);
    expect(board.props).toMatchObject({ movableColor: 'none', lastMove: ['e2', 'e4'] });
    expect(next()).toBeVisible();
    expect(next()).toHaveFocus();
  });

  it('puts the piece back and says "Försök igen" after any other move, with the task still there', () => {
    setup();
    const before = board.props!.resetKey;
    drag('a2', 'a3');
    expect(screen.getByText(/Försök igen!/)).toBeInTheDocument();
    expect(screen.getByText(/Flytta en bonde\./)).toBeInTheDocument();
    expect(board.props!.fen).toBe(find!.fen);
    expect(board.props!.resetKey).not.toBe(before);
    expect(board.props!.movableColor).toBe('white');
    // "Nästa" is not offered (and not reachable) until the exercise is solved.
    expect(screen.queryByRole('button', { name: 'Nästa' })).not.toBeInTheDocument();
  });

  it('lets the child try as often as they like', () => {
    setup();
    for (const to of ['a3', 'b3', 'c3', 'd3', 'f3', 'g3', 'h3']) {
      drag(to.replace('3', '2'), to);
      expect(screen.getByText(/Försök igen!/)).toBeInTheDocument();
    }
    drag(...FIND_RIGHT);
    expect(screen.getByText('Bra gjort!')).toBeInTheDocument();
    expect(screen.queryByText(/Försök igen!/)).not.toBeInTheDocument();
  });

  it('goes on to the next exercise', async () => {
    setup();
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    expect(screen.getByText('Ta pjäsen.')).toBeInTheDocument();
    expect(board.props!.fen).toBe(capture!.fen);
    expect(screen.getByRole('img', { name: 'Uppgift 2 av 3' })).toBeInTheDocument();
  });

  it('asks which piece a pawn becomes, and takes the move once it is the right one', async () => {
    setup(promoting);
    drag('a7', 'a8');
    await userEvent.click(await screen.findByRole('button', { name: 'Dam' }));
    expect(screen.getByText('Bra gjort!')).toBeInTheDocument();
  });

  it('counts a move to the wrong piece after a promotion as a try again', async () => {
    setup(promoting);
    drag('a7', 'a8');
    await userEvent.click(await screen.findByRole('button', { name: 'Springare' }));
    expect(screen.getByText(/Försök igen!/)).toBeInTheDocument();
  });
});

describe('LessonRunner: the end', () => {
  async function finish(tries: string[][][]) {
    for (const moves of tries) {
      for (const [from, to] of moves) drag(from!, to!);
      await userEvent.click(next());
    }
  }

  it('is completed when all were solved at the first try, and says so once', async () => {
    setup();
    await finish([[[...FIND_RIGHT]], [[...CAPTURE_RIGHT]], [[...ESCAPE_RIGHT]]]);
    expect(screen.getByRole('heading', { name: 'Bra jobbat!' })).toBeInTheDocument();
    expect(screen.getByText('Du klarade 3 av 3 på första försöket.')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      lessonId: 'fixture-lesson',
      correct: 3,
      total: 3,
      passed: true,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Klart' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });

  it('shows the stickers it was given on the end screen of a finished lesson, with the owl cheering', async () => {
    setup(lesson, ['first-lesson']);
    expect(screen.queryByText('Du fick ett klistermärke!')).not.toBeInTheDocument();
    await finish([[[...FIND_RIGHT]], [[...CAPTURE_RIGHT]], [[...ESCAPE_RIGHT]]]);
    expect(screen.getByText('Du fick ett klistermärke!')).toBeInTheDocument();
    expect(screen.getByText('Första lektionen')).toBeInTheDocument();
    expect(screen.getByTestId('owl')).toHaveAttribute('data-mood', 'hurra');
  });

  it('shows no stickers after a lesson that has to be done again', async () => {
    setup(lesson, ['first-lesson']);
    await finish([[['a2', 'a3'], [...FIND_RIGHT]], [[...CAPTURE_RIGHT]], [[...ESCAPE_RIGHT]]]);
    expect(screen.getByRole('heading', { name: 'Nästan där!' })).toBeInTheDocument();
    expect(screen.queryByText('Du fick ett klistermärke!')).not.toBeInTheDocument();
  });

  it('is not completed with too many second tries, and offers to do it again, nothing more', async () => {
    setup();
    await finish([[['a2', 'a3'], [...FIND_RIGHT]], [[...CAPTURE_RIGHT]], [[...ESCAPE_RIGHT]]]);
    expect(screen.getByRole('heading', { name: 'Nästan där!' })).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.queryByText(/Du klarade/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    expect(screen.getByText('Flytta en bonde.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Uppgift 1 av 3' })).toBeInTheDocument();
    // This time it is all right at the first try.
    await finish([[[...FIND_RIGHT]], [[...CAPTURE_RIGHT]], [[...ESCAPE_RIGHT]]]);
    expect(screen.getByRole('heading', { name: 'Bra jobbat!' })).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('counts 4 of 5 as completed', async () => {
    setup({ ...fixtureLesson, exercises: [find!, capture!, escape!, mate!, find!] });
    await finish([
      [['a2', 'a3'], [...FIND_RIGHT]],
      [[...CAPTURE_RIGHT]],
      [[...ESCAPE_RIGHT]],
      [['a1', 'a8']],
      [[...FIND_RIGHT]],
    ]);
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: 4, passed: true }));
  });
});

describe('LessonRunner: hints', () => {
  it('gives the three tiers of a hint on Tips, the last one the move from the lesson itself', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tips' }));
    expect(screen.getByTestId('owl-message')).not.toBeEmpty();
    await userEvent.click(screen.getByRole('button', { name: 'Mer tips' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mer tips' }));
    await waitFor(() =>
      expect(screen.getByTestId('owl-message')).toHaveTextContent('Flytta bonden från e2 till e4.'),
    );
    expect(board.props!.marks).toEqual({ move: ['e2', 'e4'] });
  });

  it('does not count an exercise as solved at the first try when the move was shown', async () => {
    setup({ ...lesson, exercises: [find!] });
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getByRole('button', { name: /tips/i }));
    }
    await waitFor(() => expect(board.props!.marks).toEqual({ move: ['e2', 'e4'] }));
    drag('e2', 'e4');
    // The hint gives way to the cheer once the exercise is solved.
    expect(screen.getByTestId('owl-message')).toHaveTextContent('Bra gjort!');
    await userEvent.click(next());
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Nästan där!' })).toBeInTheDocument();
  });

  /** Opens the three tiers of the hint, up to the move itself, and closes the hint again. */
  async function showTheMoveAndClose(move: [string, string]) {
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getByRole('button', { name: /tips/i }));
    }
    await waitFor(() => expect(board.props!.marks).toEqual({ move }));
    await userEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(board.props!.marks).not.toEqual({ move });
  }

  it('does not count an exercise as solved at the first try when the move was shown and the hint closed', async () => {
    setup({ ...lesson, exercises: [find!] });
    await showTheMoveAndClose(['e2', 'e4']);
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Nästan där!' })).toBeInTheDocument();
  });

  it('counts the next exercise on its own after one where the move was shown', async () => {
    setup({ ...fixtureLesson, exercises: [find!, capture!, escape!, mate!, find!] });
    await showTheMoveAndClose(['e2', 'e4']);
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    for (const moves of [[CAPTURE_RIGHT], [ESCAPE_RIGHT], [['a1', 'a8']], [FIND_RIGHT]]) {
      for (const [from, to] of moves) drag(from!, to!);
      await userEvent.click(next());
    }
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: 4, passed: true }));
  });

  it('counts the exercises again from the start when the lesson is done over', async () => {
    setup({ ...lesson, exercises: [find!] });
    await showTheMoveAndClose(['e2', 'e4']);
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    await userEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: 1, passed: true }));
  });

  it('gives no hint unless asked', () => {
    setup();
    expect(screen.getByTestId('owl-message')).toBeEmptyDOMElement();
  });
});

describe('LessonRunner: tone', () => {
  // Words that would label a move as wrong or the child as having failed.
  const BLAME = /\bfel\w*|\bwrong\b|incorrect|\bmistake|\bfail|misslyck|\berror\b|\boops\b|\boj\b/i;

  function allTexts(tree: unknown): string[] {
    if (typeof tree === 'string') return [tree];
    return Object.values(tree as object).flatMap(allTexts);
  }

  it.each([
    ['sv', sv],
    ['en', en],
  ] as const)('has no text in the lessons namespace that blames (%s)', (_language, strings) => {
    for (const value of allTexts(strings.lessons)) expect(value).not.toMatch(BLAME);
  });

  it('says "Försök igen" and not "fel" after a move that is not an answer, in Swedish', () => {
    setup();
    drag('a2', 'a3');
    expect(screen.getByText(/Försök igen!/)).toBeInTheDocument();
    expect(text()).not.toMatch(BLAME);
  });

  it('says "Try again" and not "wrong" after a move that is not an answer, in English', async () => {
    await act(() => i18n.changeLanguage('en'));
    setup();
    drag('a2', 'a3');
    expect(screen.getByText(/Try again!/)).toBeInTheDocument();
    expect(text()).not.toMatch(BLAME);
  });

  it('shows the "almost there" end without blame, in both languages', async () => {
    for (const language of ['sv', 'en']) {
      await act(() => i18n.changeLanguage(language));
      const { unmount } = render(
        <MemoryRouter>
          <LessonRunner lesson={{ ...lesson, exercises: [find!] }} leaveTo="/" />
        </MemoryRouter>,
      );
      drag('a2', 'a3');
      drag(...FIND_RIGHT);
      await userEvent.click(next());
      expect(text()).not.toMatch(BLAME);
      unmount();
    }
  });

  it('never uses the owl\'s "oj" look or a red colour for a move that is not an answer', () => {
    setup();
    drag('a2', 'a3');
    expect(screen.getByTestId('owl')).not.toHaveAttribute('data-mood', 'oj');
    expect(document.body.innerHTML).not.toMatch(/red-|danger|error/i);
  });
});

describe('LessonRunner: the owl', () => {
  const mood = () => screen.getByTestId('owl').getAttribute('data-mood');

  it('is neutral at first, neutral after another move, glad after a right one', () => {
    setup();
    expect(mood()).toBe('neutral');
    drag('a2', 'a3');
    expect(mood()).toBe('neutral');
    drag(...FIND_RIGHT);
    expect(mood()).toBe('glad');
  });

  it('thinks while a hint is shown and is neutral again once it is closed', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tips' }));
    expect(mood()).toBe('tanker');
    await userEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(mood()).toBe('neutral');
  });

  it('is glad, not thinking, once a hinted exercise is solved', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tips' }));
    drag(...FIND_RIGHT);
    expect(mood()).toBe('glad');
  });

  it('cheers at the end of a completed lesson, and is glad about one to do again', async () => {
    setup({ ...lesson, exercises: [find!] });
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    expect(mood()).toBe('hurra');
    expect(screen.getByTestId('owl')).toHaveAttribute('alt', '');

    await userEvent.click(screen.getByRole('button', { name: 'Gör om lektionen' }));
    drag('a2', 'a3');
    drag(...FIND_RIGHT);
    await userEvent.click(next());
    expect(mood()).toBe('glad');
  });

  it('is never oj on any screen of a lesson with wrong moves and hints', async () => {
    setup({ ...lesson, exercises: [find!] });
    const seen = new Set<string | null>([mood()]);
    drag('a2', 'a3');
    seen.add(mood());
    await userEvent.click(screen.getByRole('button', { name: 'Tips' }));
    seen.add(mood());
    drag(...FIND_RIGHT);
    seen.add(mood());
    await userEvent.click(next());
    seen.add(mood());
    expect(seen).not.toContain('oj');
  });
});

describe('LessonRunner: reaching the controls', () => {
  it('has a back arrow that leaves the lesson', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });
});
