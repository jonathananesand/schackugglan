import { cx } from './cx';
import angra from '../assets/brand/icons/angra.svg?raw';
import bock from '../assets/brand/icons/bock.svg?raw';
import figur from '../assets/brand/icons/figur.svg?raw';
import kugghjul from '../assets/brand/icons/kugghjul.svg?raw';
import las from '../assets/brand/icons/las.svg?raw';
import lektioner from '../assets/brand/icons/lektioner.svg?raw';
import penna from '../assets/brand/icons/penna.svg?raw';
import pilNer from '../assets/brand/icons/pil-ner.svg?raw';
import pokal from '../assets/brand/icons/pokal.svg?raw';
import pussel from '../assets/brand/icons/pussel.svg?raw';
import spela from '../assets/brand/icons/spela.svg?raw';
import stang from '../assets/brand/icons/stang.svg?raw';
import tillbaka from '../assets/brand/icons/tillbaka.svg?raw';
import tips from '../assets/brand/icons/tips.svg?raw';

// Inlined, not `<img>`, because the icons draw with `currentColor` and an image would not take
// the text colour. Add an icon to the interface only together with the control that uses it.
// `angra`, `bock`, `figur`, `kugghjul`, `las`, `penna` and `pil-ner` are not in the supplied set: drawn in the same style (24 px grid,
// 2 px stroke, round caps and joins; `figur` is a filled silhouette).
const ICONS = {
  angra,
  bock,
  figur,
  kugghjul,
  las,
  lektioner,
  penna,
  'pil-ner': pilNer,
  pokal,
  pussel,
  spela,
  stang,
  tillbaka,
  tips,
};

export type IconName = keyof typeof ICONS;

/**
 * Always decorative: the control it sits in has a text label or an `aria-label`. The supplied files carry a Swedish
 * `aria-label`, which is dropped here so no text lives outside the translation files.
 */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  const svg = ICONS[name].trim().replace(/\s(role|aria-label)="[^"]*"/g, '');
  return (
    <span
      aria-hidden="true"
      data-icon={name}
      className={cx('inline-flex shrink-0 [&>svg]:size-full', className ?? 'size-6')}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
