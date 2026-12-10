import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { readBackupFile, type Backup, type BackupProblem } from './backup-parse';
import { RestoreBackup } from './RestoreBackup';

type State =
  | { kind: 'idle' }
  | { kind: 'reading' }
  | { kind: 'problem'; problem: BackupProblem }
  | { kind: 'ready'; backup: Backup; skipped: number }
  | { kind: 'done'; summary: string };

/**
 * "Välj en kopia": a file input that reads and checks the file without changing anything, shows
 * what is in it, and hands over to `RestoreBackup` for the hold and the question.
 */
export function ImportBackup() {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const input = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  // Only the latest choice counts if someone chooses again while a file is being read.
  const choice = useRef(0);

  useEffect(() => {
    if (state.kind === 'done') done.current?.focus();
  }, [state.kind]);

  async function chosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Empty it, so choosing the same file again (after fixing it) still counts as a change.
    event.target.value = '';
    if (!file) return;
    const mine = ++choice.current;
    setState({ kind: 'reading' });
    const result = await readBackupFile(file);
    if (mine !== choice.current) return;
    setState(
      result.ok
        ? { kind: 'ready', backup: result.backup, skipped: result.skipped }
        : { kind: 'problem', problem: result.problem },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xl leading-tight text-ink">{t('backup.import.title')}</h3>
      <p className="text-base font-bold text-ink">{t('backup.import.body')}</p>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={t('backup.import.file')}
        onChange={(event) => void chosen(event)}
      />
      <Button
        variant="secondary"
        className="w-full sm:w-auto sm:self-start"
        disabled={state.kind === 'reading'}
        onClick={() => input.current?.click()}
      >
        {t('backup.import.action')}
      </Button>
      {state.kind === 'reading' && (
        <p role="status" className="text-base font-bold text-ink">
          {t('backup.import.reading')}
        </p>
      )}
      {state.kind === 'problem' && (
        <p role="alert" className="text-base font-bold text-ink">
          {t(`backup.problem.${state.problem}`)}
        </p>
      )}
      {state.kind === 'ready' && (
        <RestoreBackup
          backup={state.backup}
          skipped={state.skipped}
          onCancel={() => setState({ kind: 'idle' })}
          onRestored={(summary) => setState({ kind: 'done', summary })}
        />
      )}
      {state.kind === 'done' && (
        <p
          ref={done}
          role="status"
          tabIndex={-1}
          className="text-base font-extrabold text-ink focus:outline-none"
        >
          {t('backup.done', { summary: state.summary })}
        </p>
      )}
    </div>
  );
}
