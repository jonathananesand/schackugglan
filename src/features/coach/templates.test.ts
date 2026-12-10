import { describe, expect, it } from 'vitest';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import { messageKeyFor, type HintTier, type HintTopic } from './templates';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ''): [key: string, text: string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : leaves(value, `${prefix}${key}.`),
  );
}

/** Words that grade a move. The owl asks and cheers facts, it never judges (GLOSSARY: Hint). A word counts if it starts with one of these. */
const BANNED = {
  sv: [
    'fel',
    'misstag',
    'dålig',
    'dåligt',
    'bra',
    'bäst',
    'sämre',
    'klantig',
    'oj',
    'tyvärr',
    'dum',
    'snyggt',
    'perfekt',
    'blunder',
  ],
  en: [
    'wrong',
    'mistake',
    'error',
    'bad',
    'blunder',
    'good',
    'great',
    'best',
    'worse',
    'oops',
    'unfortunately',
    'nice',
    'perfect',
    'incorrect',
    'fail',
  ],
} as const;

function bannedWordsIn(text: string, banned: readonly string[]): string[] {
  const words = text.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  return words.filter((word) => banned.some((prefix) => word.startsWith(prefix)));
}

const TOPICS: HintTopic[] = ['inCheck', 'mate', 'hanging', 'capture', 'check', 'generic'];
const TIERS: HintTier[] = [1, 2, 3];

describe('coach messages', () => {
  it.each([
    ['sv', sv, BANNED.sv],
    ['en', en, BANNED.en],
  ] as const)('say nothing that grades a move in %s', (_language, translation, banned) => {
    const coach = leaves(translation.coach as Tree, 'coach.');
    expect(coach.length).toBeGreaterThan(0);
    for (const [key, text] of coach) {
      expect(bannedWordsIn(text, banned), key).toEqual([]);
    }
  });

  it('the scan catches the words it is there for', () => {
    expect(bannedWordsIn('Det var ett misstag. Fel drag, dåligt!', BANNED.sv)).toEqual([
      'misstag',
      'fel',
      'dåligt',
    ]);
    expect(bannedWordsIn('That was wrong. A mistake, a bad move.', BANNED.en)).toEqual([
      'wrong',
      'mistake',
      'bad',
    ]);
  });

  it('exist in both languages for every tier and topic', () => {
    const swedish = new Map(leaves(sv as Tree));
    const english = new Map(leaves(en as Tree));
    for (const tier of TIERS) {
      for (const topic of TOPICS) {
        const key = messageKeyFor(tier, topic);
        expect(swedish.has(key), `sv ${key}`).toBe(true);
        expect(english.has(key), `en ${key}`).toBe(true);
      }
    }
  });

  it('tiers 1 and 2 are questions, never instructions', () => {
    for (const translation of [sv, en]) {
      for (const [key, text] of leaves(translation.coach.hint as Tree, 'coach.hint.')) {
        if (key.includes('.tier1.') || key.includes('.tier2.')) expect(text, key).toContain('?');
      }
    }
  });
});
