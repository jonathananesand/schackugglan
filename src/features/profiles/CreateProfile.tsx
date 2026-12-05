import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { cx } from '../../components/cx';
import { Icon } from '../../components/Icon';
import { RadioGroup, type RadioOption } from '../../components/RadioGroup';
import { Avatar } from './Avatar';
import { AVATAR_ANIMALS, type AvatarAnimal } from './avatars';
import { Frame } from './Frame';
import { MAX_NAME_LENGTH, useProfiles } from './profiles-store';
import { ProfilesGate } from './ProfilesGate';

function Form() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const create = useProfiles((state) => state.create);
  const profiles = useProfiles((state) => state.profiles);
  const taken = profiles.map((p) => p.animal);
  const [name, setName] = useState('');
  // Start on an animal nobody has yet, so two children do not end up with the same one by default.
  const [animal, setAnimal] = useState<AvatarAnimal>(
    () => AVATAR_ANIMALS.find((a) => !taken.includes(a)) ?? AVATAR_ANIMALS[0],
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<'quota' | 'blocked' | 'unavailable' | null>(null);

  const ready = name.trim() !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setProblem(null);
    const result = await create({ name, animal });
    if (result.ok) {
      void navigate('/');
      return;
    }
    setSaving(false);
    setProblem(
      result.reason === 'quota' || result.reason === 'blocked' ? result.reason : 'unavailable',
    );
  }

  const options: RadioOption<AvatarAnimal>[] = AVATAR_ANIMALS.map((value) => ({
    value,
    label: t(`profiles.animal.${value}`),
    className: (checked) =>
      cx(
        'lip relative flex min-h-12 items-center justify-center rounded-2xl p-2 transition-colors short:p-1',
        checked ? 'bg-primary' : 'bg-page hover:bg-surface-alt',
      ),
    children: (
      <>
        <Avatar animal={value} className="size-16 sm:size-24 short:size-12" />
        {animal === value && (
          <span
            aria-hidden="true"
            className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full bg-accent text-on-accent"
          >
            <Icon name="bock" className="size-5" />
          </span>
        )}
      </>
    ),
  }));

  return (
    <Frame
      title={t('profiles.create.title')}
      back={taken.length > 0 ? '/profiles' : '/'}
      mood="glad"
    >
      <form onSubmit={(event) => void submit(event)} className="w-full max-w-xl">
        <Card className="flex flex-col gap-4 rounded-3xl p-4 sm:gap-5 sm:p-7 short:gap-3 short:p-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="profile-name" className="text-lg font-bold text-ink">
              {t('profiles.create.nameLabel')}
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              className="h-14 w-full rounded-xl border-2 border-border bg-surface px-4 text-2xl font-bold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus short:h-12"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span aria-hidden="true" className="text-lg font-bold text-ink">
              {t('profiles.create.animalLabel')}
            </span>
            <RadioGroup
              label={t('profiles.create.animalLabel')}
              value={animal}
              onChange={setAnimal}
              options={options}
              className="grid grid-cols-3 justify-items-center gap-3 short:grid-cols-6 short:gap-2"
            />
          </div>

          {problem && (
            <p role="alert" className="text-lg font-bold text-ink">
              {t(`profiles.create.errors.${problem}`)}
            </p>
          )}

          <Button
            type="submit"
            size="xl"
            disabled={!ready || saving}
            className="w-full max-sm:min-h-16! max-sm:text-2xl! short:min-h-14! short:text-2xl!"
          >
            {t('profiles.create.done')}
          </Button>
        </Card>
      </form>
    </Frame>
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
