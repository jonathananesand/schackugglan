import type { ReactNode } from 'react';
import { cx } from './cx';

/**
 * A speech bubble whose tail points at the owl. The owl stands beside the bubble in portrait and
 * above it in landscape, so the tail is on the left, then on top. Purely visual: the live region
 * goes inside it, never around it.
 */
export function SpeechBubble({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('relative rounded-xl border-2 border-border bg-surface p-3', className)}>
      {children}
      <span
        aria-hidden="true"
        className={cx(
          'absolute size-4 rotate-45 border-border bg-surface',
          'top-6 -left-[0.6rem] border-b-2 border-l-2',
          'landscape:-top-[0.6rem] landscape:left-1/2 landscape:-ml-2 landscape:border-b-0 landscape:border-t-2',
        )}
      />
    </div>
  );
}
