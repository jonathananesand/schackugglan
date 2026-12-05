import { Owl, type OwlMood } from '../../components/Owl';
import { SpeechBubble } from '../../components/SpeechBubble';
import { cx } from '../../components/cx';

export interface OwlBubbleProps {
  mood: OwlMood;
  /**
   * The calm line about the game that is always there ("Vit flyttade bonden från e2 till e4.").
   * Plain text, not read out: the player bars already announce the moves.
   */
  line: string;
  /**
   * What the owl says instead of the line when it has something to say (a hint, a question). This
   * is the one `aria-live` region of the owl: it is read out when it appears and nothing else is.
   */
  message?: string;
  /**
   * What the owl says instead of the line that a screen reader already has from elsewhere (a cheer
   * repeats what the player bar announces about the move). Shown, never read out.
   */
  quiet?: string;
  className?: string;
}

/**
 * The owl and its speech bubble: beside each other on an upright screen, the owl above the bubble
 * in landscape. The owl is decoration, the text beside it says it all. The bubble keeps a minimum
 * height so that it does not jump when the text changes length.
 */
export function OwlBubble({ mood, line, message, quiet, className }: OwlBubbleProps) {
  return (
    <div className={cx('flex items-center gap-3 landscape:flex-col landscape:gap-2', className)}>
      <Owl mood={mood} className="size-20 landscape:size-36 short:size-16" />
      <SpeechBubble className="min-h-22 w-full flex-1 landscape:min-h-30 short:min-h-26">
        <div className="text-base leading-snug text-ink short:text-sm">
          {!message && !quiet && <p data-testid="owl-line">{line}</p>}
          {!message && quiet && (
            <p data-testid="owl-quiet" className="font-bold">
              {quiet}
            </p>
          )}
          {/* Always in the page, so a screen reader that has met it hears every change. */}
          <p aria-live="polite" data-testid="owl-message" className="font-bold empty:hidden">
            {message}
          </p>
        </div>
      </SpeechBubble>
    </div>
  );
}
