/** What a hint is about: the side to move being in check, else the first detector that fires, or `generic` when none does. */
export type HintTopic = 'inCheck' | 'mate' | 'hanging' | 'capture' | 'check' | 'generic';

export type HintTier = 1 | 2 | 3;

/** The keys of the hint messages in `sv.json` and `en.json`, so a typo is a compile error. */
export type HintMessageKey =
  | 'coach.hint.tier1.inCheck'
  | 'coach.hint.tier1.mate'
  | 'coach.hint.tier1.hanging'
  | 'coach.hint.tier1.capture'
  | 'coach.hint.tier1.check'
  | 'coach.hint.tier1.generic'
  | 'coach.hint.tier2.inCheck'
  | 'coach.hint.tier2.mate'
  | 'coach.hint.tier2.hanging'
  | 'coach.hint.tier2.capture'
  | 'coach.hint.tier2.check'
  | 'coach.hint.tier2.generic'
  | 'coach.hint.tier3.move';

/** The message for a tier. Tier 3 is the same sentence whatever the topic: the move speaks for itself. */
export function messageKeyFor(tier: HintTier, topic: HintTopic): HintMessageKey {
  if (tier === 3) return 'coach.hint.tier3.move';
  return `coach.hint.tier${tier}.${topic}`;
}
