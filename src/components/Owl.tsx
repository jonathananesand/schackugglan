import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import neutral from '../assets/brand/logo-mark.svg';
import glad from '../assets/brand/owl-glad.svg';
import hurra from '../assets/brand/owl-hurra.svg';
import oj from '../assets/brand/owl-oj.svg';
import tanker from '../assets/brand/owl-tanker.svg';
import { cx } from './cx';

export type OwlMood = 'neutral' | 'glad' | 'tanker' | 'hurra' | 'oj';

// All five are imported, so Vite bundles them (the small ones as data URIs) and a change of mood
// never waits for a download.
const SRC: Record<OwlMood, string> = { neutral, glad, tanker, hurra, oj };

type OwlProps = {
  mood: OwlMood;
  /** Size classes, for example `size-24`. */
  className?: string;
  /**
   * True (the default) when text beside the owl already says what it shows. Set it to false to
   * give the picture its own spoken description.
   */
  decorative?: boolean;
};

/** The mascot. It hops once when the mood changes (not on first show) and never under reduced motion. */
export function Owl({ mood, className, decorative = true }: OwlProps) {
  const { t } = useTranslation();
  // Count mood changes while rendering, so the image can restart its hop on each one.
  const [shown, setShown] = useState(mood);
  const [changes, setChanges] = useState(0);
  if (shown !== mood) {
    setShown(mood);
    setChanges(changes + 1);
  }

  return (
    <img
      key={changes}
      src={SRC[mood]}
      alt={decorative ? '' : t(`owl.${mood}`)}
      data-testid="owl"
      data-mood={mood}
      className={cx('shrink-0', changes > 0 && 'motion-safe:animate-owl-hop', className)}
    />
  );
}
