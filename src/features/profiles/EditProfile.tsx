import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { HoldButton } from '../../components/HoldButton';
import { AVATAR_ANIMALS, isAvatarAnimal } from './avatars';
import { ProfileForm } from './ProfileForm';
import { useProfiles } from './profiles-store';
import { ProfilesGate } from './ProfilesGate';

/** For a grown-up: holding the button for three seconds, then a question, removes the player. */
function DeleteSection({ id, name }: { id: number; name: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const remove = useProfiles((state) => state.remove);
  const [asking, setAsking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setRemoving(true);
    setFailed(false);
    const result = await remove(id);
    if (result.ok) {
      void navigate('/profiles', { replace: true });
      return;
    }
    setRemoving(false);
    setFailed(true);
  }

  return (
    <section
      aria-labelledby="grown-ups"
      className="flex w-full max-w-xl flex-col items-center gap-2 short:gap-1"
    >
      <h2 id="grown-ups" className="text-base font-bold text-ink">
        {t('profiles.edit.grownUps')}
      </h2>
      <HoldButton onComplete={() => setAsking(true)} className="w-full max-w-xs">
        {t('profiles.edit.delete', { name })}
      </HoldButton>
      <Dialog
        open={asking}
        onOpenChange={(open) => {
          if (removing) return;
          setAsking(open);
          if (!open) setFailed(false);
        }}
        title={t('profiles.edit.confirm.title', { name })}
        description={t('profiles.edit.confirm.body', { name })}
      >
        {failed && (
          <p role="alert" className="mb-3 font-bold text-ink">
            {t('profiles.edit.confirm.error')}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="secondary"
            size="lg"
            disabled={removing}
            onClick={() => setAsking(false)}
          >
            {t('profiles.edit.confirm.no')}
          </Button>
          <Button size="lg" disabled={removing} onClick={() => void confirm()}>
            {t('profiles.edit.confirm.yes')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}

function Form() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const update = useProfiles((state) => state.update);
  const profile = useProfiles((state) => state.profiles.find((p) => String(p.id) === id));

  // A link to someone who is not there (removed, or never was): back to the choice.
  if (!profile) return <Navigate to="/profiles" replace />;

  return (
    <ProfileForm
      key={profile.id}
      title={t('profiles.edit.title')}
      back="/profiles"
      initial={{
        name: profile.name,
        animal: isAvatarAnimal(profile.animal) ? profile.animal : AVATAR_ANIMALS[0],
      }}
      save={(fields) => update(profile.id, fields)}
      onSaved={() => void navigate('/profiles')}
    >
      <DeleteSection id={profile.id} name={profile.name} />
    </ProfileForm>
  );
}

/** "Ändra spelare": rename and change animal, and, for a grown-up, remove the player. */
export function EditProfile() {
  const { t } = useTranslation();
  return (
    <ProfilesGate title={t('profiles.edit.title')}>
      <Form />
    </ProfilesGate>
  );
}
