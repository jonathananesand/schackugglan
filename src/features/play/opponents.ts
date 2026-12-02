import type { LevelId } from '../../engine/levels';

/**
 * The picture and the owl's line for each opponent. The emoji are placeholders for illustrated
 * animals and live only here, so swapping them is one change. `key` is the name in `owl.*`.
 */
export const ANIMALS: readonly {
  id: LevelId;
  key: 'mus' | 'kanin' | 'rav' | 'bjorn' | 'lejon';
  emoji: string;
}[] = [
  { id: 1, key: 'mus', emoji: '🐭' },
  { id: 2, key: 'kanin', emoji: '🐰' },
  { id: 3, key: 'rav', emoji: '🦊' },
  { id: 4, key: 'bjorn', emoji: '🐻' },
  { id: 5, key: 'lejon', emoji: '🦁' },
];

export const FRIEND = { key: 'kompis', emoji: '👫' } as const;
