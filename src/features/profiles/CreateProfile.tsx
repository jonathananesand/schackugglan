import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AVATAR_ANIMALS } from './avatars';
import { ProfileForm } from './ProfileForm';
import { useProfiles } from './profiles-store';
import { ProfilesGate } from './ProfilesGate';

function Form() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const create = useProfiles((state) => state.create);
  const profiles = useProfiles((state) => state.profiles);
  const taken = profiles.map((p) => p.animal);

  return (
    <ProfileForm
      title={t('profiles.create.title')}
      back={taken.length > 0 ? '/profiles' : '/'}
      // Start on an animal nobody has yet, so two children do not end up with the same one by default.
      initial={{
        name: '',
        animal: AVATAR_ANIMALS.find((a) => !taken.includes(a)) ?? AVATAR_ANIMALS[0],
      }}
      save={create}
      onSaved={() => void navigate('/')}
    />
  );
}

/** First-run and "Ny spelare": a name and an animal, nothing else. */
export function CreateProfile() {
  const { t } = useTranslation();
  return (
    <ProfilesGate title={t('profiles.create.title')}>
      <Form />
    </ProfilesGate>
  );
}
