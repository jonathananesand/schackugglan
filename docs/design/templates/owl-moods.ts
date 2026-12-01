// Reference for the mascot mood model. Adapt names/paths to the codebase's conventions.
// The SVGs are imported as URLs through Vite so they get hashed and respect the base path.
import neutral from '../assets/brand/logo-mark.svg';
import glad from '../assets/brand/owl-glad.svg';
import tanker from '../assets/brand/owl-tanker.svg';
import hurra from '../assets/brand/owl-hurra.svg';
import oj from '../assets/brand/owl-oj.svg';

export type OwlMood = 'neutral' | 'glad' | 'tanker' | 'hurra' | 'oj';

export const OWL_SRC: Record<OwlMood, string> = { neutral, glad, tanker, hurra, oj };

/** Swedish alt text, used only when the owl is NOT next to coach text that already says the same thing. */
export const OWL_ALT: Record<OwlMood, string> = {
  neutral: 'Schackugglan',
  glad: 'Ugglan är glad',
  tanker: 'Ugglan tänker',
  hurra: 'Ugglan jublar',
  oj: 'Ugglan säger oj',
};

/**
 * Map the app's existing coach/game events to a mood. The event names here are
 * placeholders: replace them with whatever the code already emits.
 */
export function moodFor(event: string): OwlMood {
  switch (event) {
    case 'good-move':
    case 'best-move':
    case 'lesson-step-correct':
    case 'greeting':
      return 'glad';
    case 'engine-thinking':
    case 'hint':
      return 'tanker';
    case 'puzzle-solved':
    case 'lesson-complete':
    case 'game-won':
    case 'checkmate-by-player':
      return 'hurra';
    case 'mistake':
    case 'blunder':
    case 'missed-tactic':
      return 'oj';
    default:
      return 'neutral';
  }
}
