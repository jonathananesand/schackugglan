import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '../../i18n/en.json';
import sv from '../../i18n/sv.json';
import {
  LEVEL_STICKER_ART_IDS,
  SPECIAL_STICKER_ART_IDS,
  STAGE_STICKER_ART_IDS,
  STICKER_ART,
  STICKER_ART_IDS,
} from './index';

// The owl palette (`docs/design/tokens/brand.css`) plus the owl's pink cheek and the avatar ice blue. A sticker
// may use only these, so the set stays one family with the owl.
const PALETTE = new Set(
  [
    '#22306B',
    '#1A2452',
    '#5068CF',
    '#33479E',
    '#FFC53D',
    '#F4B225',
    '#FF8A1F',
    '#FFE9A8',
    '#EEF2FC',
    '#FFFFFF',
    '#2F9E6E',
    '#FF9FB0',
    '#D6DEF7',
  ].map((hex) => hex.toLowerCase()),
);

describe('sticker art', () => {
  it('has one art per stage 0 to 6, the four specials and one animal per level, named by the agreed ids', () => {
    expect(STAGE_STICKER_ART_IDS).toEqual([
      'stage-stage0',
      'stage-stage1',
      'stage-stage2',
      'stage-stage3',
      'stage-stage4',
      'stage-stage5',
      'stage-stage6',
    ]);
    expect(SPECIAL_STICKER_ART_IDS).toEqual([
      'first-lesson',
      'first-three-stars',
      'first-game',
      'all-stars-stage',
    ]);
    expect(LEVEL_STICKER_ART_IDS).toEqual([
      'beat-level-1',
      'beat-level-2',
      'beat-level-3',
      'beat-level-4',
      'beat-level-5',
    ]);
    expect(STICKER_ART_IDS).toHaveLength(16);
  });

  it('has art for every id and no art without an id', () => {
    for (const id of STICKER_ART_IDS) expect(STICKER_ART[id], id).toMatch(/^<svg\b/);
    const files = readdirSync(__dirname)
      .filter((name) => name.endsWith('.svg'))
      .map((name) => name.replace(/\.svg$/, ''))
      .sort();
    expect(files).toEqual([...STICKER_ART_IDS].sort());
  });

  it.each([...STICKER_ART_IDS])('%s is flat, decorative and in the owl palette', (id) => {
    const svg = readFileSync(join(__dirname, `${id}.svg`), 'utf8');
    expect(svg).toContain('viewBox="0 0 256 256"');
    // Decorative: hidden from assistive tech, the sticker's name is real text next to it.
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toMatch(/\b(role|aria-label)=/);
    expect(svg).not.toMatch(/<(text|title|desc|script|image|foreignObject)\b/i);
    // Flat: no gradients or filters, no ids (several stickers can sit in one page).
    expect(svg).not.toMatch(/<(linearGradient|radialGradient|filter|clipPath|mask)\b/);
    expect(svg).not.toMatch(/\sid="/);
    const colours = [...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase());
    expect(colours.length).toBeGreaterThan(0);
    for (const colour of colours) expect(PALETTE.has(colour), `${id}: ${colour}`).toBe(true);
  });

  it.each([
    ['sv', sv],
    ['en', en],
  ] as const)('has a %s name for every sticker', (_lang, strings) => {
    for (const id of STICKER_ART_IDS) {
      expect(strings.stickers[id].name.trim(), id).not.toBe('');
    }
    expect(Object.keys(strings.stickers).sort()).toEqual([...STICKER_ART_IDS].sort());
  });
});
