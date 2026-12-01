import { describe, expect, it, vi } from 'vitest';
import en from './en.json';
import i18n from './index';
import sv from './sv.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : flatten(value, `${prefix}${key}.`),
  );
}

function leaves(tree: Tree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === 'string' ? [value] : leaves(value),
  );
}

describe('i18n', () => {
  it('has exactly the same keys in Swedish and English', () => {
    expect(flatten(en).sort()).toEqual(flatten(sv).sort());
  });

  it('has no empty translations', () => {
    for (const value of [...leaves(sv), ...leaves(en)]) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('defaults to Swedish', () => {
    expect(i18n.language).toBe('sv');
    expect(i18n.t('common.close')).toBe('Stäng');
  });

  it('switches language and updates the html lang attribute', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('common.close')).toBe('Close');
    expect(document.documentElement.lang).toBe('en');
  });

  it('reports a missing key as an error instead of failing silently', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    // @ts-expect-error the key does not exist, which is exactly what the type check catches
    i18n.t('this.key.does.not.exist');
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('this.key.does.not.exist'));
    consoleError.mockRestore();
  });
});
