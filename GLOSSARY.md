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

**Hint**:
Help the child asks for, in up to three tiers (a question, a highlight, the move). A hint is never automatic.
_Avoid_: Tip (the button is labelled "Tips", the thing is a hint), suggestion
