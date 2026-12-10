import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { openDb } from '../../storage/db';
import { backupFileName, createBackup, serializeBackup } from './backup';
import { downloadText } from './download';

type Result =
  { kind: 'busy' } | { kind: 'empty' } | { kind: 'error' } | { kind: 'done'; file: string };

/** "Spara en kopia": one JSON file with everything, handed to the browser as a download. */
export function ExportBackup() {
  const { t } = useTranslation();
  const [result, setResult] = useState<Result>();

  async function save() {
    setResult({ kind: 'busy' });
    try {
      const db = await openDb();
      let backup;
      try {
        backup = await createBackup(db);
      } finally {
        db.close();
      }
      if (backup.profiles.length === 0) return setResult({ kind: 'empty' });
      const file = backupFileName();
      downloadText(file, serializeBackup(backup));
      setResult({ kind: 'done', file });
    } catch {
      setResult({ kind: 'error' });
    }
  }

  const busy = result?.kind === 'busy';
  return (
    <div className="flex flex-col gap-3">
      <Button
        className="w-full sm:w-auto sm:self-start"
        disabled={busy}
        onClick={() => void save()}
      >
        {busy ? t('backup.export.busy') : t('backup.export.action')}
      </Button>
      {result?.kind === 'done' && (
        <p role="status" className="text-base font-extrabold text-ink">
          {t('backup.export.done', { file: result.file })}
        </p>
      )}
      {result?.kind === 'empty' && (
        <p role="status" className="text-base font-bold text-ink">
          {t('backup.export.empty')}
        </p>
      )}
      {result?.kind === 'error' && (
        <p role="alert" className="text-base font-bold text-ink">
          {t('backup.export.error')}
        </p>
      )}
    </div>
  );
}
