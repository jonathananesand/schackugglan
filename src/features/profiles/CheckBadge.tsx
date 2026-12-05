import { Icon } from '../../components/Icon';

/** The tick on the chosen tile or animal, so the choice never rests on colour alone. */
export function CheckBadge() {
  return (
    <span
      aria-hidden="true"
      data-testid="check-badge"
      className="absolute -top-2 -right-2 flex size-8 items-center justify-center rounded-full bg-accent text-on-accent ring-4 ring-surface"
    >
      <Icon name="bock" className="size-5" />
    </span>
  );
}
