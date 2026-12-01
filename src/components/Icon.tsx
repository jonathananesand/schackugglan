import { cx } from './cx';
import hem from '../assets/brand/icons/hem.svg?raw';
import meny from '../assets/brand/icons/meny.svg?raw';
import spela from '../assets/brand/icons/spela.svg?raw';
import tillbaka from '../assets/brand/icons/tillbaka.svg?raw';
import vandBradet from '../assets/brand/icons/vand-bradet.svg?raw';

// Inlined, not `<img>`, because the icons draw with `currentColor` and an image would not take
// the text colour. Add an icon to the interface only together with the control that uses it.
const ICONS = { hem, meny, spela, tillbaka, 'vand-bradet': vandBradet };

export type IconName = keyof typeof ICONS;

/**
 * Always decorative: the control it sits in has a text label. The supplied files carry a Swedish
 * `aria-label`, which is dropped here so no text lives outside the translation files.
 */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  const svg = ICONS[name].replace(/\s(role|aria-label)="[^"]*"/g, '');
  return (
    <span
      aria-hidden="true"
      data-icon={name}
      className={cx('inline-flex shrink-0 [&>svg]:size-full', className ?? 'size-6')}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
