import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');
const TOKENS = join(__dirname, 'tokens.css');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function tokenColors(): Record<string, string> {
  const css = readFileSync(TOKENS, 'utf8');
  return Object.fromEntries(
    [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]),
  ) as Record<string, string>;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('design tokens', () => {
  const colors = tokenColors();

  it('defines the semantic colors the UI kit relies on', () => {
    for (const name of [
      'page',
      'surface',
      'ink',
      'ink-muted',
      'primary',
      'on-primary',
      'accent',
      'on-accent',
      'focus',
    ]) {
      expect(colors, `missing --color-${name}`).toHaveProperty(name);
    }
  });

  it('keeps raw hex colors inside tokens.css only', () => {
    const offenders = walk(SRC)
      .filter((file) => /\.(ts|tsx|css)$/.test(file) && file !== TOKENS)
      .filter((file) => !/\.test\.(ts|tsx)$/.test(file))
      .filter((file) => /#[0-9a-fA-F]{3,8}\b/.test(readFileSync(file, 'utf8')))
      .map((file) => relative(SRC, file));
    expect(offenders).toEqual([]);
  });

  it.each([
    ['ink', 'page'],
    ['ink', 'surface'],
    ['ink-muted', 'page'],
    ['ink-muted', 'surface'],
    ['ink', 'surface-alt'],
    ['ink', 'accent'],
    ['on-primary', 'primary'],
    ['on-primary', 'primary-hover'],
    ['on-accent', 'accent'],
  ])('text %s on %s has contrast of at least 4.5:1', (fg, bg) => {
    expect(contrast(colors[fg]!, colors[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it('has a switch track with at least 3:1 contrast against the white card it sits on', () => {
    expect(contrast(colors['switch-on']!, colors['surface']!)).toBeGreaterThanOrEqual(3);
  });

  it('has a focus color with at least 3:1 contrast against page and surface', () => {
    expect(contrast(colors['focus']!, colors['page']!)).toBeGreaterThanOrEqual(3);
    expect(contrast(colors['focus']!, colors['surface']!)).toBeGreaterThanOrEqual(3);
  });

  it('has a border color that a button outline can be seen by (3:1 on page and surface)', () => {
    expect(contrast(colors['border']!, colors['page']!)).toBeGreaterThanOrEqual(3);
    expect(contrast(colors['border']!, colors['surface']!)).toBeGreaterThanOrEqual(3);
  });
});
