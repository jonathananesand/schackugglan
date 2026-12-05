import { Icon } from '../../components/Icon';
import { cx } from '../../components/cx';
import { AVATAR_SRC, isAvatarAnimal } from './avatars';

/**
 * A child's animal in a circle. Decorative: the name beside it says who it is. A profile whose
 * animal is not known (data from a newer version) gets the plain figure instead of a broken picture.
 */
export function Avatar({ animal, className }: { animal?: string; className?: string }) {
  if (animal !== undefined && isAvatarAnimal(animal)) {
    return (
      <img
        src={AVATAR_SRC[animal]}
        alt=""
        data-animal={animal}
        className={cx('shrink-0 rounded-full', className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-accent text-ink',
        className,
      )}
    >
      <Icon name="figur" className="size-3/5" />
    </span>
  );
}
