# Schackugglan

A Swedish chess coach for two children. This is the language of the coach and the mascot, so the code, the copy and the plan use the same words.

## Language

**Owl** (Swedish: _ugglan_):
The mascot and the coach's face. It is the logo and it appears beside the coach's message. It never judges a move.
_Avoid_: Mascot (in code), bird, avatar (avatars are the kids' profile animals, a different thing)

**Mood**:
One of the owl's five looks: `neutral`, `glad`, `tanker`, `hurra`, `oj`. A mood is chosen by an owl event and never by the owl itself.
_Avoid_: State, emotion, expression

**Owl event**:
Something that already happens in the app and may change the owl's mood, such as a new game, checkmate or a drawn game. An event the app does not emit has no mood.
_Avoid_: Trigger, reaction

**Coach**:
The optional, off-by-default behaviour where the owl speaks up about big things such as a piece about to be lost. Not the same as the owl, which is always present.
_Avoid_: Tutor, assistant

**Speak-up**:
A gentle question the owl asks on its own after the child's move, only with "Ugglan hjälper mig" on and only about big things (a piece about to be lost, a missed mate in 1). It comes with "Försök igen", which takes the move back. Never a verdict.
_Avoid_: Warning, alert, correction

**Cheer**:
A short fact the glad owl says about the child's own move ("Du tog en löpare!", "Schack!"). It says what happened, never whether it was good.
_Avoid_: Praise, compliment, reward

**Takeback** (Swedish: _Ångra_):
Undoing the child's last move and the computer's answer to it. Always free and unlimited, with or without the switch. Not available once the game is over.
_Avoid_: Rewind, revert

**Hint**:
Help the child asks for, in up to three tiers (a question, a highlight, the move). A hint is never automatic.
_Avoid_: Tip (the button is labelled "Tips", the thing is a hint), suggestion
