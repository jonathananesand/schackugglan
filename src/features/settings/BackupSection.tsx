import { useTranslation } from 'react-i18next';
import { ExportBackup } from './ExportBackup';
import { ImportBackup } from './ImportBackup';

/**
 * The inside of "Säkerhetskopia" on the settings screen: save everything as one file, and get it
 * back. Nothing leaves the device: the file is made and read in the browser, and only a download
 * and a file the person chose are involved.
 */
export function BackupSection() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base font-bold text-ink">{t('backup.body')}</p>
      <ExportBackup />
      <hr className="border-border" />
      <ImportBackup />
    </div>
  );
}
