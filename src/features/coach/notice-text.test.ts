import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { describeNotice } from './notice-text';

describe('describeNotice', () => {
  const t = i18n.t.bind(i18n);

  beforeEach(async () => {
    await i18n.changeLanguage('sv');
  });

  it.each([
    [{ kind: 'cheer', fact: 'capture', piece: 'b' }, 'Du tog en löpare!'],
    [{ kind: 'cheer', fact: 'capture', piece: 'p' }, 'Du tog en bonde!'],
    [{ kind: 'cheer', fact: 'check' }, 'Schack!'],
    [{ kind: 'cheer', fact: 'castle' }, 'Du rockerade!'],
    [{ kind: 'cheer', fact: 'promotion', piece: 'q' }, 'Du fick en dam!'],
    [
      { kind: 'speakUp', topic: 'hanging', piece: 'q', square: 'h5' },
      'Kan motståndaren ta damen på h5? Vill du prova igen?',
    ],
    [
      { kind: 'speakUp', topic: 'mate' },
      'Kan du sätta matt i ett drag? Vill du titta en gång till?',
    ],
  ] as const)('says %j in Swedish', (notice, text) => {
    expect(describeNotice(t, notice)).toBe(text);
  });

  it('speaks English when asked to', async () => {
    await i18n.changeLanguage('en');
    const en = i18n.t.bind(i18n);
    expect(describeNotice(en, { kind: 'cheer', fact: 'capture', piece: 'n' })).toBe(
      'You took a knight!',
    );
    expect(describeNotice(en, { kind: 'cheer', fact: 'check' })).toBe('Check!');
  });

  it('gives a cheer the glad owl and a question the calm one', async () => {
    const { moodForNotice } = await import('./notice-text');
    expect(moodForNotice({ kind: 'cheer', fact: 'check' })).toBe('glad');
    expect(moodForNotice({ kind: 'speakUp', topic: 'mate' })).toBeUndefined();
  });
});
