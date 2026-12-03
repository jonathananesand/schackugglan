# Handoff 2: start hub, game setup, player bars and result screens

This brief continues `docs/design/HANDOFF.md`. All of its hard rules still apply: no third-party requests, no new features beyond what is described here, assets that work under `/schackugglan/`, Swedish and English text, 48 px touch targets, 4.5:1 text contrast, `prefers-reduced-motion` respected, small commits, and lint/typecheck/test/build/e2e green at the end.

Reference images of the designs are in `docs/design/reference/start-and-play/` (see the list at the end). Look at them before each phase. They show more than this phase covers, so follow this brief where they differ.

Start with Phase 0 and show Jonathan the plan before changing code.

## The new structure

The start screen becomes a hub. Each area has a yellow "choosing" screen and a light-blue board screen.

| Screen | Route | Back arrow goes to |
| --- | --- | --- |
| Start (hub) | `#/` | (none) |
| Välj motståndare (setup) | `#/play/new` | `#/` |
| Parti (board) | `#/play` | `#/play/new` |
| Lektioner, Pussel | `#/lessons`, `#/puzzles` | not built yet |

Rules that hold everywhere:
- Yellow screens are for choosing. Board screens use the light background (`--su-is`).
- The back arrow, top left, always goes one step up, never further.
- The language flag appears on the start screen only.
- The last chosen opponent and colour are remembered on the device, so a returning child only has to press Starta.

If the existing router or route names differ, keep the existing ones that already work (for example `#/play`) and add the new ones. Opening `#/play` with no game in progress should go to `#/play/new`.

## Out of scope for this handoff

- The owl as coach during play (tips, undo, praise, move judging). The play screen has **no owl** in this handoff. Keep any existing owl/coach component code so it can be reused later, but don't render it on the board screen.
- The "Ugglan hjälper mig" switch on the setup screen. It's visible in the reference images; leave it out.
- Lesson and puzzle content. Their hub cards are hidden for now (Phase 1).
- Medals or any stored win history beyond the last chosen opponent and colour.
- Custom avatars. The player is always "Du" with the default figure.
- The "Gå igenom partiet" review button.

## Phase 0: look first

Read the router, the current start screen, the current play screen including the "Nytt parti" dialog and the "Partiet är slut" dialog, the i18n setup (the app already switches between Svenska and English), and the existing narration code that produces lines like "Vit tog en löpare med damen på h3". Find out:
- how a new game is started today (opponent, colour, "En kompis") and where those settings live
- how the game-over state is detected (checkmate, stalemate, other draws, resign if it exists)
- whether the e2e tests have a way to load a position or force a game end; if not, propose a dev/test-only hook

Write the plan. Wait for Jonathan's go-ahead.

## Phase 1: start screen as hub, flag menu

Layout (desktop, see `hub-desktop.png`):
- Yellow checkerboard background as on today's start screen.
- Top right: the language flag button. Nothing else in the top bar.
- Centre: the owl (`owl-glad.svg`, about 220 px) beside the wordmark "Schackugglan" (Baloo 2 800, about 96 px) and the tagline below it.
- Below: a row of large cards, about 210 px tall, radius 28 px. Each card is a real link (`<a href>`) with a 64 px round icon, a title in Baloo 2 800 and one short line.
  - Spela: dark card (`--su-midnatt` background, white title, `--su-vanilj` line, icon circle in `--su-solros`).
  - Lektioner and Pussel: white cards (`--su-midnatt` text, `--su-text-muted` line, icon circle in `--su-is`).
- Phone (`hub-phone.png`): owl about 150 px above the wordmark, cards stacked full width, about 96 px tall, icon left and text right.

Lektioner and Pussel: put them behind a single feature flag (for example `FEATURES.lessons` and `FEATURES.puzzles`, both `false`). While they're off, render only the Spela card, centred. Don't show "coming soon" cards.

Flag menu:
- A `<button>` showing the current language's flag and a small chevron, with `aria-haspopup="true"`, `aria-expanded`, and `aria-label` "Språk: Svenska" or "Language: English".
- It opens a small white menu below it with one row per language: flag, the language's own name ("Svenska", "English") and a check mark on the current one. Rows are `role="menuitemradio"` with `aria-checked`.
- Choosing a language uses the existing i18n switch and closes the menu. Esc and a click outside close it too, and focus returns to the button.
- Flags are inline SVG (Sweden: blue `#006AA7`, yellow `#FECC02` cross; English: the UK flag). Keep them in the repo, not loaded from anywhere.
- Remove the old Svenska/English buttons from the start screen.

Done when: the hub works at 1280 px and 390 px, Spela goes to `#/play/new`, the flag menu works with mouse, touch and keyboard, and the language choice still persists the way it does today.

## Phase 2: setup screen (replaces the "Nytt parti" dialog)

Route `#/play/new`, yellow background, back arrow top left (icon only, see below). Desktop (`setup-desktop.png`): a row with the owl column on the left and the choices on the right. Phone (`setup-phone.png`): the owl row on top, choices below.

Owl column: `logo-mark.svg` (about 220 px desktop, 92 px phone) with a speech bubble whose text changes with the selected opponent (copy table below). The bubble is `aria-live="polite"`.

Choices, top to bottom:
1. Heading "Vem vill du spela mot?" (Baloo 2 800, about 52 px desktop, 30 px phone).
2. Opponent cards in a grid (3 columns desktop, 2 on phone), one per existing opponent: Mus, Kanin, Räv, Björn, Lejon, En kompis. Each card shows the animal, its name and its strength as five dots (filled = level). "En kompis" shows "2 spelare" instead of dots.
   - Use the emoji 🐭 🐰 🦊 🐻 🦁 👫 as placeholders for now, in a `<span aria-hidden="true">`. Illustrated animals will replace them later, so keep them in one place.
   - Selected card: `--su-midnatt` background, white text, filled dots in `--su-solros`. Others: white background.
   - The group is `role="radiogroup"`, each card a `<button role="radio" aria-checked>` with an `aria-label` such as "Räv, nivå 3 av 5".
3. "Du spelar som" with two pill buttons, Vit (♔) and Svart (♚), as a second radiogroup. Hidden when "En kompis" is selected.
4. "Starta": a full-width dark pill button with the pawn icon. It starts the game with the chosen settings and goes to `#/play`.

Remember the last opponent and colour in `localStorage` (wrapped in try/catch, falling back to Mus and Vit) and preselect them.

Remove the "Nytt parti" dialog from the board screen once this works.

## Phase 3: board screen with player bars

The board screen (`play-desktop.png`, `play-phone.png`) has:
- The back arrow top left: an icon-only `<button>` or link, `aria-label` and `title` "Tillbaka", 28 px arrow in `--su-midnatt`, no border or background, 48 × 48 px tap area, a faint round hover, visible focus ring. Add the arrow as `docs/design/assets/icons/tillbaka.svg` in the same style as the other icons (paths `M19 12H5` and `M11 6L5 12L11 18`).
- The board, centred and as large as fits. Keep the current board colours and pieces.
- A player bar directly above the board (the opponent) and one directly below (the child), each exactly as wide as the board's squares.
- No owl, no speech bubble, no "Meny" button.

The player bar (one component):
- Transparent background. No card, no border. Height about 68 px desktop, 60 px phone.
- Left: a round avatar, 50 px (44 px on phone). Opponent: the animal on a `--su-vanilj` circle. Child: a simple person silhouette in `--su-midnatt` on a `--su-solros` circle.
- Then the name in Baloo 2 800 (opponent "Räven" etc., child "Du"), a small chip with the king glyph and "Vit" or "Svart", and for computer opponents the five strength dots.
- Second line, small and muted: what that player just did, from the existing narration code, shortened to the player's own move ("Flyttade löparen till e6", "Tog springaren på f6"). Only the player who just moved shows a line. It's `aria-live="polite"`.
- Right: the pieces this player has captured, as small piece glyphs, with an `aria-label` such as "Räven har tagit: en bonde". Compute them from the game.
- Turn: the active player's avatar gets a thin ring (`0 0 0 3px` page background, then `0 0 0 6px #3A4FB8`). The child's bar also shows a "Din tur" pill (`--su-solros` background, `--su-midnatt` text) on its turn. While the engine thinks, the opponent's bar shows "Tänker" with three small animated dots instead of the move line. No other highlighting.
- "En kompis": two bars named "Vit" and "Svart", both with the default figure, and the turn pill reads "Din tur" on whichever side is to move.

Done when: the screen works at 1440 × 900, 880 × 960 and 390 × 844 without scrolling, captured pieces and turn are always correct, and screen readers hear the opponent's move.

## Phase 4: result screen (replaces the "Partiet är slut" dialog)

The final position stays visible and highlighted, with the last move and the mated king shown as today.

Wide screens (landscape and at least about 1100 px wide; tune it so the board never shrinks): a white panel, about 460 px wide, radius 32 px, sits beside the board (`result-*-desktop.png`). Everything else (phone, narrow windows) gets a bottom sheet (`result-*-phone.png`) with radius 28 px on the top corners and a "Visa brädet" button that collapses it to a small bar at the bottom showing the title and a "Visa resultat" button.

Panel content, top to bottom:
1. A picture (decorative, `aria-hidden`):
   - Win: the opponent's animal inside a gold circle (`--su-solros` with a `--su-solros-deep` border) hanging from a red and blue ribbon, plus a short confetti burst (about 2.5 s, plays once, none under reduced motion).
   - Loss: the opponent's animal on a `--su-vanilj` circle with a small trophy badge (the `pokal` icon) at its lower right.
   - Draw: the child's figure and the animal side by side with a large "=" between them.
2. The title (Baloo 2 800, about 42 px desktop, 27 px phone). It's an `<h1 tabindex="-1">` and receives focus when the panel appears.
3. One line on how it ended.
4. A tip box (light `--su-is` background with the `tips` icon) when the copy table has a tip for this ending.
5. "Spela igen": full-width dark pill. Starts a new game with the same opponent and colour.
6. A suggestion card (`--su-vanilj`, radius 22 px) with the suggested animal, its dots and an arrow. After a win: the next stronger opponent. After a loss: the next weaker one. Not shown for draws, for "En kompis", or when there is no stronger/weaker opponent. It goes to the setup screen with that opponent preselected.
7. "Byt motståndare": a quiet text link to the setup screen.

Nothing closes the panel automatically. Esc collapses the phone sheet.

Remove the old "Partiet är slut" dialog once this works.

## Copy

Use the existing i18n system. Names in {braces} are filled in; use the definite form for opponents in bars and results (Musen, Kaninen, Räven, Björnen, Lejonet / Mouse, Rabbit, Fox, Bear, Lion). Keep any existing strings that already say the same thing.

| Key | Svenska | English |
| --- | --- | --- |
| hub.play | Spela | Play |
| hub.play.line | Spela mot ett djur eller en kompis | Play an animal or a friend |
| hub.lessons | Lektioner | Lessons |
| hub.lessons.line | Lär dig pjäserna steg för steg | Learn the pieces step by step |
| hub.puzzles | Pussel | Puzzles |
| hub.puzzles.line | Klura ut det bästa draget | Find the best move |
| lang.label | Språk: Svenska | Language: English |
| back | Tillbaka | Back |
| setup.title | Vem vill du spela mot? | Who do you want to play? |
| setup.side | Du spelar som | You play as |
| setup.white / setup.black | Vit / Svart | White / Black |
| setup.start | Starta | Start |
| setup.twoPlayers | 2 spelare | 2 players |
| setup.level | {namn}, nivå {n} av 5 | {name}, level {n} of 5 |
| owl.mus | Musen är ny på schack. Perfekt att börja med! | The mouse is new to chess. Perfect to start with! |
| owl.kanin | Kaninen hoppar gärna runt och glömmer ibland sina pjäser. | The rabbit loves to hop around and sometimes forgets its pieces. |
| owl.rav | Räven är lurig. Se upp för fällor! | The fox is sly. Watch out for traps! |
| owl.bjorn | Björnen är stark och tänker noga på varje drag. | The bear is strong and thinks carefully about every move. |
| owl.lejon | Lejonet är skogens bästa spelare. Vågar du? | The lion is the best player in the forest. Dare to try? |
| owl.kompis | Spela mot en kompis på samma skärm. Ni turas om att flytta. | Play a friend on the same screen. Take turns to move. |
| bar.you | Du | You |
| bar.yourTurn | Din tur | Your turn |
| bar.thinking | Tänker | Thinking |
| bar.captured | {namn} har tagit: {pjäser} | {name} has taken: {pieces} |
| result.win.title | Du vann mot {Räven}! | You beat the {Fox}! |
| result.win.line | Schackmatt på {n} drag. Snyggt jobbat! | Checkmate in {n} moves. Well done! |
| result.loss.title | {Räven} vann den här gången | The {Fox} won this time |
| result.loss.line | Bra kämpat! Varje parti gör dig lite bättre. | Good fight! Every game makes you a little better. |
| result.stalemate.title | Patt! Det blev oavgjort | Stalemate! It’s a draw |
| result.stalemate.line | {Räven} kunde inte flytta någon pjäs, men stod inte i schack. Då blir det oavgjort. | The {Fox} couldn’t move any piece but wasn’t in check. That makes it a draw. |
| result.stalemate.tip | Med en dam: lämna alltid en ruta fri för den andra kungen, och ge sedan schackmatt. | With a queen: always leave the other king a free square, then give checkmate. |
| result.draw.title | Oavgjort! | Draw! |
| result.draw.repetition | Samma ställning tre gånger. Det blev oavgjort. | The same position three times. It’s a draw. |
| result.draw.material | Ingen kan ge schackmatt längre. Det blev oavgjort. | Nobody can give checkmate any more. It’s a draw. |
| result.draw.fifty | 50 drag utan att någon tog en pjäs eller flyttade en bonde. Det blev oavgjort. | 50 moves without a capture or a pawn move. It’s a draw. |
| result.friend.title | {Vit} vann! | {White} wins! |
| result.friend.line | Schackmatt på {n} drag. | Checkmate in {n} moves. |
| result.tip.queen | {Räven} gav schackmatt med damen. Håll koll på damens linjer mot din kung. | The {Fox} gave checkmate with the queen. Keep an eye on the queen’s lines towards your king. |
| result.tip.rook | {Räven} gav schackmatt med tornet. Se upp när din kung står vid kanten. | The {Fox} gave checkmate with a rook. Be careful when your king is on the edge. |
| result.tip.bishop | {Räven} gav schackmatt med löparen. Titta efter långa diagonaler mot din kung. | The {Fox} gave checkmate with a bishop. Look out for long diagonals towards your king. |
| result.tip.knight | {Räven} gav schackmatt med springaren. Springaren hoppar, så den går inte att stoppa med en pjäs emellan. | The {Fox} gave checkmate with a knight. Knights jump, so you can’t block them. |
| result.tip.pawn | {Räven} gav schackmatt med en bonde. Även bönder kan ge schackmatt! | The {Fox} gave checkmate with a pawn. Even pawns can give checkmate! |
| result.playAgain | Spela igen | Play again |
| result.harder | Vågar du möta {Björnen}? | Dare to face the {Bear}? |
| result.easier | Prova mot {Kaninen} | Try the {Rabbit} |
| result.change | Byt motståndare | Change opponent |
| result.showBoard | Visa brädet | Show board |
| result.showResult | Visa resultat | Show result |

Loss tips: pick the one matching the piece that gave mate. The stalemate tip is shown only when the child caused the stalemate. If the app has a resign option, treat it as a loss with no tip, and add a line saying who resigned.

Use typographic apostrophes (’) in text.

## Tests

- Update every unit and e2e test that used the old start-screen buttons, the "Nytt parti" dialog, the "Meny" button or the "Partiet är slut" dialog.
- New e2e tests:
  - hub → setup → board → back → back, at 1280 px and 390 px
  - the flag menu with the keyboard (open, choose, Esc, focus returns)
  - the setup remembers the last opponent and colour after a reload
  - the player bars show the correct turn and captured pieces after a few moves
  - win, loss and stalemate each show the right title, line and actions (use a test hook to load the final position), and focus lands on the title
  - "Visa brädet" and "Visa resultat" on the phone sheet
  - nothing animates with reduced motion turned on
- Playwright screenshots at 1440 × 900, 880 × 960 and 390 × 844 for each new screen, compared by eye against the reference images.

When done: lint, typecheck, unit tests, build and e2e all pass. Give Jonathan a summary per phase with the screenshots, and list anything you couldn't match or left out.

## Reference images

In `docs/design/reference/start-and-play/`:

| File | Shows |
| --- | --- |
| `structure.png` | The screen map and the four rules |
| `hub-desktop.png`, `hub-phone.png` | Start screen (Lektioner and Pussel cards are hidden in this phase) |
| `setup-desktop.png`, `setup-phone.png` | Setup screen (ignore the "Ugglan hjälper mig" switch) |
| `play-desktop.png`, `play-phone.png` | Board screen with player bars |
| `result-win-desktop.png`, `result-loss-desktop.png`, `result-draw-desktop.png` | Result panel beside the board |
| `result-win-phone.png` | Result as a bottom sheet |
