import type { TFunction } from 'i18next';
import type { OwlMood } from '../../components/Owl';
import type { CoachNotice } from './coach';

/** The words of a notice, for the bubble and the live region. Facts and questions, no verdicts. */
export function describeNotice(t: TFunction, notice: CoachNotice): string {
  if (notice.kind === 'cheer') {
    switch (notice.fact) {
      case 'capture':
        return t('coach.cheer.capture', { piece: t(`play.pieceA.${notice.piece}`) });
      case 'promotion':
        return t('coach.cheer.promotion', { piece: t(`play.pieceA.${notice.piece}`) });
      case 'check':
        return t('coach.cheer.check');
      case 'castle':
        return t('coach.cheer.castle');
    }
  }
  if (notice.topic === 'mate') return t('coach.speakUp.mate');
  return t('coach.speakUp.hanging', {
    piece: t(`play.piece.${notice.piece}`),
    square: notice.square,
  });
}

/** A cheer makes the owl glad. A question leaves it as it is: nothing is wrong. */
export function moodForNotice(notice: CoachNotice): OwlMood | undefined {
  return notice.kind === 'cheer' ? 'glad' : undefined;
}
