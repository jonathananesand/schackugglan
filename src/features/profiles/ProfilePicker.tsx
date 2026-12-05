import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { ICON_BUTTON_CLASS } from '../../components/iconButtonClass';
import { CheckBadge } from './CheckBadge';
import { Frame } from './Frame';
import { Avatar } from './Avatar';
import { isAvatarAnimal } from './avatars';
import { useProfiles } from './profiles-store';
import { ProfilesGate } from './ProfilesGate';

const TILE =
  'lip flex min-h-12 w-36 flex-col items-center justify-center gap-2 rounded-2xl p-3 transition-colors ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ' +
  'sm:w-44 sm:p-4 short:w-28 short:gap-1 short:p-2';

function Tiles() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profiles = useProfiles((state) => state.profiles);
  const activeId = useProfiles((state) => state.activeId);
  const select = useProfiles((state) => state.select);

  // First run: there is nobody to pick, so go straight to making a profile.
  if (profiles.length === 0) return <Navigate to="/profiles/new" replace />;

  return (
    <Frame title={t('profiles.title')}>
      <ul className="flex flex-wrap justify-center gap-4 short:gap-3">
        {profiles.map((profile) => {
          const active = profile.id === activeId;
          return (
            <li key={profile.id} className="relative">
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                aria-label={
                  isAvatarAnimal(profile.animal)
                    ? t('profiles.tile', {
                        name: profile.name,
                        animal: t(`profiles.animal.${profile.animal}`),
                      })
                    : profile.name
                }
                onClick={() => {
                  select(profile.id);
                  void navigate('/');
                }}
                className={cx(
                  TILE,
                  'relative',
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface text-ink hover:bg-surface-alt',
                )}
              >
                {active && <CheckBadge />}
                <Avatar animal={profile.animal} className="size-24 sm:size-28 short:size-14" />
                <span
                  aria-hidden="true"
                  className="font-display w-full text-xl leading-tight font-extrabold break-words sm:text-2xl short:text-lg"
                >
                  {profile.name}
                </span>
              </button>
              {/* Next to the tile, not in it: a button inside a button is not allowed. */}
              <button
                type="button"
                aria-label={t('profiles.edit.action', { name: profile.name })}
                title={t('profiles.edit.action', { name: profile.name })}
                onClick={() => void navigate(`/profiles/${profile.id}/edit`)}
                className={cx(
                  ICON_BUTTON_CLASS,
                  'absolute top-0 left-0 bg-surface text-ink ring-2 ring-border hover:bg-surface-alt',
                )}
              >
                <Icon name="penna" className="size-6" />
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => void navigate('/profiles/new')}
            className={cx(TILE, 'bg-surface-alt text-ink hover:bg-surface')}
          >
            <span
              aria-hidden="true"
              className="font-display flex size-24 items-center justify-center rounded-full bg-surface text-6xl leading-none font-extrabold sm:size-28 short:size-14 short:text-4xl"
            >
              +
            </span>
            <span className="font-display text-xl leading-tight font-extrabold sm:text-2xl short:text-lg">
              {t('profiles.newPlayer')}
            </span>
          </button>
        </li>
      </ul>
    </Frame>
  );
}

/** "Vem spelar?": a tile for each profile and one for a new player. No passwords; tapping is the login. */
export function ProfilePicker() {
  const { t } = useTranslation();
  return (
    <ProfilesGate title={t('profiles.title')}>
      <Tiles />
    </ProfilesGate>
  );
}
