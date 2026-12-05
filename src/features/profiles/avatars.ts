import groda from '../../assets/avatars/groda.svg';
import igelkott from '../../assets/avatars/igelkott.svg';
import katt from '../../assets/avatars/katt.svg';
import panda from '../../assets/avatars/panda.svg';
import pingvin from '../../assets/avatars/pingvin.svg';
import val from '../../assets/avatars/val.svg';

/**
 * The animals a child can be. None is an opponent (mus, kanin, räv, björn, lejon) and none is the
 * owl, so "who plays" and "who is played against" never look alike. The key is what the profile
 * stores in `animal` and what `profiles.animal.*` in the translations is named after: renaming one
 * orphans the profiles that use it.
 */
export const AVATAR_ANIMALS = ['groda', 'katt', 'pingvin', 'igelkott', 'panda', 'val'] as const;
export type AvatarAnimal = (typeof AVATAR_ANIMALS)[number];

export const AVATAR_SRC: Record<AvatarAnimal, string> = {
  groda,
  katt,
  pingvin,
  igelkott,
  panda,
  val,
};

export const isAvatarAnimal = (value: string): value is AvatarAnimal =>
  (AVATAR_ANIMALS as readonly string[]).includes(value);
