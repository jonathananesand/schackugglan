import type { TFunction } from 'i18next';
import type { BackupSummary } from './backup';

/** "2 spelare, 31 lektioner, 9 klistermärken", with the right plural of each. */
export function summaryText(t: TFunction, { players, lessons, stickers }: BackupSummary): string {
  return t('backup.count.summary', {
    players: t('backup.count.players', { count: players }),
    lessons: t('backup.count.lessons', { count: lessons }),
    stickers: t('backup.count.stickers', { count: stickers }),
  });
}
