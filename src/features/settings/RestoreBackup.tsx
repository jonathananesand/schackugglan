import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { HoldButton } from '../../components/HoldButton';
import { summarize } from './backup';
import type { Backup } from './backup-parse';
import { restoreAndReload } from './restore-and-reload';
import { summaryText } from './summary-text';

/**
 * What is in the chosen file, and the way to put it in: a three second hold, then a question, then
 * everything on the device is replaced (all or nothing). The wording is that of "Börja om med
 * stjärnorna": a grown-up's decision, said in plain words, with "Behåll" as the safe answer.
 */
export function RestoreBackup({
  backup,
  skipped,
  onCancel,
  onRestored,
}: {
  backup: Backup;
  /** How many lessons and stickers of the file this version does not know. */
  skipped: number;
  onCancel: () => void;
  onRestored: (summary: string) => void;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  const hold = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);
  const summary = summaryText(t, summarize(backup));

  // The dialog has no trigger to hand focus back to, so the hold button gets it.
  useEffect(() => {
    if (wasAsking.current && !asking) hold.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  async function replace() {
    setWorking(true);
    setFailed(false);
    try {
      await restoreAndReload(backup);
    } catch {
      setWorking(false);
      setFailed(true);
      return;
    }
    onRestored(summary);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-extrabold text-ink">{t('backup.import.found', { summary })}</p>
      <p className="text-base text-ink">
        {t('backup.import.players', { names: backup.profiles.map((p) => p.name).join(', ') })}
      </p>
      {skipped > 0 && (
        <p className="text-base text-ink">{t('backup.import.skipped', { count: skipped })}</p>
      )}
      <p className="text-base font-bold text-ink">{t('backup.import.warning')}</p>
      <HoldButton ref={hold} onComplete={() => setAsking(true)} className="w-full max-w-xs">
        {t('backup.import.replace')}
      </HoldButton>
      <Button variant="secondary" className="w-full sm:w-auto sm:self-start" onClick={onCancel}>
        {t('backup.import.cancel')}
      </Button>
      <Dialog
        open={asking}
        onOpenChange={(open) => {
          if (working) return;
          setAsking(open);
          if (!open) setFailed(false);
        }}
        title={t('backup.confirm.title')}
        description={t('backup.confirm.body', { summary })}
      >
        {failed && (
          <p role="alert" className="mb-3 font-bold text-ink">
            {t('backup.confirm.error')}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" size="lg" disabled={working} onClick={() => setAsking(false)}>
            {t('backup.confirm.no')}
          </Button>
          <Button size="lg" disabled={working} onClick={() => void replace()}>
            {t('backup.confirm.yes')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
