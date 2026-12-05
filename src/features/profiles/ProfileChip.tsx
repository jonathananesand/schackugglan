import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Avatar } from './Avatar';
import { activeProfile, useProfiles } from './profiles-store';

/**
 * Who is playing, as a link to the picker: the start page's way into "Vem spelar?". It asks for
 * the profiles itself, and stays out of sight until they are read so it does not flash.
 */
export function ProfileChip() {
  const { t } = useTranslation();
  const status = useProfiles((state) => state.status);
  const active = useProfiles(activeProfile);
  const load = useProfiles((state) => state.load);

  useEffect(() => {
    if (useProfiles.getState().status === 'idle') void load();
  }, [load]);

  if (status === 'idle' || status === 'loading') return null;

  return (
    <Link
      to="/profiles"
      aria-label={active ? t('profiles.change', { name: active.name }) : undefined}
      className="flex min-h-12 max-w-[60vw] items-center gap-2 rounded-full bg-surface py-1 pr-4 pl-1 text-lg font-bold text-ink shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)] hover:bg-surface-alt focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <Avatar animal={active?.animal} className="size-10" />
      <span className="truncate">{active ? active.name : t('profiles.title')}</span>
    </Link>
  );
}
