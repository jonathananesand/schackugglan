import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { cx } from '../../components/cx';
import { RadioGroup, type RadioOption } from '../../components/RadioGroup';
import { Avatar } from './Avatar';
import { AVATAR_ANIMALS, type AvatarAnimal } from './avatars';
import { CheckBadge } from './CheckBadge';
import { Frame } from './Frame';
import { clampName } from './profiles-store';

export interface ProfileFields {
  name: string;
  animal: AvatarAnimal;
}

/**
 * The form for making a player and for changing one: a name and an animal, nothing else. What
 * "Klart" does is up to `save`, which answers with a result like the store's. Whatever else the
 * screen has (the delete section of the edit screen) goes in `children`, under the form.
 */
export function ProfileForm(props: ProfileFormProps) {
  // A saved form starts over: empty fields, not saving. `saving` stays true after a save so that a
  // second tap on "Klart" cannot make a duplicate while the screen changes, and that is only right
  // if the screen really does go away. When the route does not remount it (two navigations drawn
  // as one, or two routes that show the same screen), the old form would stay stuck and disabled.
  const [round, setRound] = useState(0);
  return (
    <FilledForm
      key={round}
      {...props}
      onSaved={() => {
        setRound((value) => value + 1);
        props.onSaved();
      }}
    />
  );
}

interface ProfileFormProps {
  title: string;
  back: string;
  initial: ProfileFields;
  save: (fields: ProfileFields) => Promise<{ ok: true } | { ok: false; reason: string }>;
  onSaved: () => void;
  children?: ReactNode;
}

function FilledForm({ title, back, initial, save, onSaved, children }: ProfileFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial.name);
  const [animal, setAnimal] = useState<AvatarAnimal>(initial.animal);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<'quota' | 'blocked' | 'unavailable' | null>(null);

  const ready = name.trim() !== '';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setProblem(null);
    const result = await save({ name, animal });
    if (result.ok) {
      onSaved();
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
        {animal === value && <CheckBadge />}
      </>
    ),
  }));

  return (
    <Frame title={title} back={back} mood="glad">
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
              onChange={(event) => setName(clampName(event.target.value))}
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
      {children}
    </Frame>
  );
}
