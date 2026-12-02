import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { describeEnding } from './ending';
import { gameResult } from '../../chess/result';
import type { Opponent } from './game-store';

const t = i18n.t.bind(i18n);

/** A finished game, played from SAN moves (from the start, or from a position). */
function finished(san: string[], opponent: Opponent | null, from?: string) {
  const game = new Chess(from);
  for (const move of san) game.move(move);
  const history = game.history({ verbose: true });
  return {
    view: {
      fen: game.fen(),
      turn: game.turn() === 'w' ? ('white' as const) : ('black' as const),
      last: history.at(-1),
      result: gameResult({ pgn: game.pgn() }),
    },
    plies: history.length,
    opponent,
  };
}

const SCHOLARS_MATE = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
const FOOLS_MATE = ['f3', 'e5', 'g4', 'Qh4#'];

describe('a win against an animal', () => {
  const win = () => describeEnding(t, finished(SCHOLARS_MATE, { level: 3, plays: 'black' }));

  it('says who was beaten and how many moves it took', () => {
    expect(win()).toMatchObject({
      kind: 'win',
      animal: 3,
      title: 'Du vann mot Räven!',
      line: 'Schackmatt på 4 drag. Snyggt jobbat!',
    });
  });

  it('has no tip, and suggests the next stronger animal', () => {
    expect(win()?.tip).toBeUndefined();
    expect(win()?.suggestion).toEqual({ level: 4, text: 'Vågar du möta Björnen?' });
  });
});

describe('a loss against an animal', () => {
  const loss = () => describeEnding(t, finished(FOOLS_MATE, { level: 2, plays: 'black' }));

  it('is kind about it, and suggests the next weaker animal', () => {
    expect(loss()).toMatchObject({
      kind: 'loss',
      animal: 2,
      title: 'Kaninen vann den här gången',
      line: 'Bra kämpat! Varje parti gör dig lite bättre.',
      suggestion: { level: 1, text: 'Prova mot Musen' },
    });
  });

  it('names the piece that gave checkmate', () => {
    expect(loss()?.tip).toBe(
      'Kaninen gav schackmatt med damen. Håll koll på damens linjer mot din kung.',
    );
  });
});

describe('the tip after a loss names the piece that gave checkmate', () => {
  // Each position is one move from mate, with White (the animal) to play.
  const tipAfter = (from: string, san: string) =>
    describeEnding(t, finished([san], { level: 3, plays: 'white' }, from))?.tip;

  it('a rook', () => {
    expect(tipAfter('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'Ra8#')).toContain('med tornet');
  });
  it('a bishop', () => {
    expect(tipAfter('5bkr/6pp/8/8/8/1B6/8/6K1 w - - 0 1', 'Bd5#')).toContain('med löparen');
  });
  it('a knight', () => {
    expect(tipAfter('6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', 'Nf7#')).toContain('med springaren');
  });
  it('a pawn', () => {
    expect(tipAfter('7k/6np/5P2/8/8/1BB5/8/6K1 w - - 0 1', 'fxg7#')).toContain('med en bonde');
  });
  it('the rook that was uncovered, not the knight that moved out of its way', () => {
    expect(tipAfter('R2N3k/6pp/8/8/8/8/8/6K1 w - - 0 1', 'Ne6#')).toContain('med tornet');
  });
});

describe('the ends of the strongest and weakest animal', () => {
  it('has no stronger animal to suggest after beating the Lion', () => {
    const win = describeEnding(t, finished(SCHOLARS_MATE, { level: 5, plays: 'black' }));
    expect(win?.kind).toBe('win');
    expect(win?.suggestion).toBeUndefined();
  });

  it('has no weaker animal to suggest after losing to the Mouse', () => {
    const loss = describeEnding(t, finished(FOOLS_MATE, { level: 1, plays: 'black' }));
    expect(loss?.kind).toBe('loss');
    expect(loss?.suggestion).toBeUndefined();
  });
});

describe('a game for two', () => {
  it('names the winner by colour and counts that side’s moves, with no suggestion', () => {
    expect(describeEnding(t, finished(FOOLS_MATE, null))).toEqual({
      kind: 'win',
      animal: null,
      title: 'Svart vann!',
      line: 'Schackmatt på 2 drag.',
    });
  });
});

describe('a draw', () => {
  const STALEMATE_AFTER_QB6 = 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1';
  // The same, with the colours swapped: Black's queen stalemates White.
  const STALEMATE_AFTER_QB3 = '1q6/8/8/8/8/2k5/8/K7 b - - 0 1';

  it('by stalemate that the child caused: kind words for the animal, and a tip', () => {
    const draw = describeEnding(
      t,
      finished(['Qb6'], { level: 3, plays: 'black' }, STALEMATE_AFTER_QB6),
    );
    expect(draw).toEqual({
      kind: 'draw',
      animal: 3,
      title: 'Patt! Det blev oavgjort',
      line: 'Räven kunde inte flytta någon pjäs, men stod inte i schack. Då blir det oavgjort.',
      tip: 'Med en dam: lämna alltid en ruta fri för den andra kungen, och ge sedan schackmatt.',
    });
  });

  it('by stalemate that the animal caused: the child could not move, and there is no tip', () => {
    const draw = describeEnding(
      t,
      finished(['Qb3'], { level: 3, plays: 'black' }, STALEMATE_AFTER_QB3),
    );
    expect(draw).toMatchObject({
      kind: 'draw',
      title: 'Patt! Det blev oavgjort',
      line: 'Du kunde inte flytta någon pjäs, men stod inte i schack. Då blir det oavgjort.',
    });
    expect(draw?.tip).toBeUndefined();
  });

  it('by stalemate in a game for two: the side that could not move, and no tip', () => {
    const draw = describeEnding(t, finished(['Qb6'], null, STALEMATE_AFTER_QB6));
    expect(draw?.line).toBe(
      'Svart kunde inte flytta någon pjäs, men stod inte i schack. Då blir det oavgjort.',
    );
    expect(draw?.animal).toBeNull();
    expect(draw?.tip).toBeUndefined();
  });

  it('has no suggestion, whoever the animal is', () => {
    const draw = describeEnding(
      t,
      finished(['Qb6'], { level: 3, plays: 'black' }, STALEMATE_AFTER_QB6),
    );
    expect(draw?.suggestion).toBeUndefined();
  });

  it('by repeating the position three times', () => {
    const shuffle = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'];
    expect(describeEnding(t, finished(shuffle, null))).toMatchObject({
      title: 'Oavgjort!',
      line: 'Samma ställning tre gånger. Det blev oavgjort.',
    });
  });

  it('because no one can give checkmate any more', () => {
    expect(
      describeEnding(t, finished(['Kxb2'], null, 'k7/8/8/8/8/8/1q6/K7 w - - 0 1')),
    ).toMatchObject({
      title: 'Oavgjort!',
      line: 'Ingen kan ge schackmatt längre. Det blev oavgjort.',
    });
  });

  it('after fifty moves without a capture or a pawn move', () => {
    expect(
      describeEnding(t, finished(['Rc2'], null, 'k7/8/8/8/8/8/8/K1R5 w - - 99 80')),
    ).toMatchObject({
      title: 'Oavgjort!',
      line: '50 drag utan att någon tog en pjäs eller flyttade en bonde. Det blev oavgjort.',
    });
  });
});

describe('while the game goes on', () => {
  it('has nothing to say', () => {
    expect(describeEnding(t, finished(['e4'], null))).toBeNull();
  });
});

describe('in English', () => {
  it('uses the animal’s name without an article of its own', async () => {
    await i18n.changeLanguage('en');
    try {
      const en = i18n.t.bind(i18n);
      const win = describeEnding(en, finished(SCHOLARS_MATE, { level: 3, plays: 'black' }));
      expect(win?.title).toBe('You beat the Fox!');
      expect(win?.suggestion?.text).toBe('Dare to face the Bear?');
      const loss = describeEnding(en, finished(FOOLS_MATE, { level: 2, plays: 'black' }));
      expect(loss?.title).toBe('The Rabbit won this time');
      expect(loss?.suggestion?.text).toBe('Try the Mouse');
    } finally {
      await i18n.changeLanguage('sv');
    }
  });
});
