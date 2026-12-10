import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { HoldButton } from '../../components/HoldButton';
import { useProgress } from '../lessons/progress-store';
import { useStickers } from '../stickers/stickers-store';

/**
 * Takes back the stars and the stickers of one profile. Both stores are cleared, so every screen
 * shows it without a reload. If one of them fails the answer is no, and trying again is safe:
 * clearing what is already clear changes nothing.
 */
async function resetStars(profileId: number): Promise<boolean> {
  const results = await Promise.all([
    useProgress.getState().clear(profileId),
    useStickers.getState().clear(profileId),
  ]);
  return results.every(Boolean);
}

/**
 * "Börja om med stjärnorna" for the player: a three second hold, then a question, then the stars
 * and stickers of this player (and nobody else's) are gone. The player, their games and their
 * settings stay.
 */
export function ResetStarsSection({ id, name }: { id: number; name: string }) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const hold = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  // The dialog has no trigger to hand focus back to, so the hold button gets it: a keyboard user
  // is where they were after "Behåll", Escape or "Börja om", not at the top of the page.
  useEffect(() => {
    if (wasAsking.current && !asking) hold.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  async function confirm() {
    setClearing(true);
    setFailed(false);
    const ok = await resetStars(id);
    setClearing(false);
    if (ok) {
      setAsking(false);
      setDone(true);
    } else {
      setFailed(true);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-base font-bold text-ink">{t('settings.reset.body', { name })}</p>
      <HoldButton
        ref={hold}
        onComplete={() => {
          setDone(false);
          setAsking(true);
        }}
        className="w-full max-w-xs"
      >
        {t('settings.reset.action')}
      </HoldButton>
      {done && (
        <p role="status" className="text-center text-base font-extrabold text-ink">
          {t('settings.reset.done', { name })}
        </p>
      )}
      <Dialog
        open={asking}
        onOpenChange={(open) => {
          if (clearing) return;
          setAsking(open);
          if (!open) setFailed(false);
        }}
        title={t('settings.reset.confirm.title')}
        description={t('settings.reset.confirm.body', { name })}
      >
        {failed && (
          <p role="alert" className="mb-3 font-bold text-ink">
            {t('settings.reset.confirm.error')}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="secondary"
            size="lg"
            disabled={clearing}
            onClick={() => setAsking(false)}
          >
            {t('settings.reset.confirm.no')}
          </Button>
          <Button size="lg" disabled={clearing} onClick={() => void confirm()}>
            {t('settings.reset.confirm.yes')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
