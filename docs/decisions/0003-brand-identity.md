# 0003: Owl brand identity, applied before storage (T8)

Status: **accepted** (2026-12-01). The user tried the D5 prototype with the kids at Checkpoint B2 and chose the layouts below.

## Decision

Apply the owl identity in `docs/design/` (palette, Baloo 2 and Nunito, owl moods, interface icons, app icons, manifest, social preview) as tasks D1 to D9, between Checkpoint B and T8. The brief is `docs/design/HANDOFF.md`. This ADR records where we deliberately differ from it, because the app already had a stack and rules the brief did not know about.

## Where we differ from the brief, and why

- **One token file.** The brand palette is mapped onto the existing semantic tokens in `src/styles/tokens.css` (`page`, `ink`, `primary`, `accent`, …). The suggested `tokens/brand.css` with `--su-*` variables is not added. `tokens.test.ts` forbids hex values outside `tokens.css` and the UI uses Tailwind names, so a second token set would split the source of truth.
- **Fonts.** Keep the variable Nunito already self-hosted (`@fontsource-variable/nunito`) and add only `@fontsource/baloo-2` at weight 800, Latin subset. The brief's three static Nunito files would duplicate a font we already ship. Still no third-party request.
- **Alt text and labels through i18n.** The brief writes Swedish alt text inline. Here every string goes through `sv.json` and `en.json`.
- **Owl moods only for events that exist.** `neutral` in play, `hurra` on checkmate, `glad` on Home and on a drawn game. `tanker` is wired when the engine (T13) and hints (T19) exist. `oj` is not used for the kids' moves: `SPEC.md` forbids flagging a move as wrong, and `oj` would do exactly that. At most the Coach (T20) may use it for a gentle question, decided then. Ordinary moves, captures and checks do not change the mood, because in two-player play one child's capture is the other child's loss.
- **Colour direction replaced.** Is, Midnatt and Solros replace the cream, green and amber direction in `SPEC.md`. The board stays green and cream until D9, where the user decides on the brief's proposed recolour.
- **Manifest.** A static `public/manifest.webmanifest` lands now. T21 reuses it and its icons and does not generate a second manifest.
- **T27 shrinks.** The owl component is built in D6, so T27 only wires moods into the lesson runner.
- **No pokal or stjarna icons yet.** They wait for stars in Slice 2, so nothing on screen hints at rating or competition.

## Verdict at Checkpoint B2

The two children tried the D5 prototype (branch `prototype/kid-appeal`, commit `fcf7070`, kept as the primary source and never merged).

- **Home: variant B.** Sunny Solros ground, a huge owl, a huge title and one big play button. "A home run."
- **Play: variant C.** The board takes all the room it can. The owl, a speech bubble with the status and one button are a slim strip beside or below it. At first the kids preferred the green board, but later the user decided the handoff's blue-and-yellow board fits the brand a lot better, so **D9 is back on: light squares `#FFF3CF`, dark squares `#7C8DD6`.** Highlights were reworked for it (see below).
- **One Meny button.** Vänd brädan, Nytt parti and Till startsidan move into a menu dialog, so the strip stays small.
- **Update: the Meny button is gone.** The play screen keeps one control, an icon-only Tillbaka button (`tillbaka.svg`) in the top-left corner. Flip board is removed and a new game starts from the start page or the game-over dialog. The owl is 128px on a phone and 150px on larger upright screens, and 240px in a 340px column right of the board on wide landscape screens.
- **The keyboard move panel ("Flytta med tangentbordet") is removed.** The user's call, made after being told it was the only way to move without a pointer and that it was a SPEC requirement. Consequence: the board is now pointer-only (finger or mouse), and a person who cannot use a pointer cannot make a move. This is a known gap against WCAG 2.1.1 and the old T7 and T23 acceptance wording, both amended. The `aria-live` move announcements stay. If it is ever needed again, the panel is in git history (`MoveInput.tsx`, before this change) and an accessible board is a project of its own.

## Board colours and highlights (D9)

The old highlights were see-through yellow tints. Over the blue squares they turned muddy brown (seen on a selected pawn), and the capture ring was clipped by the square's edge. Now every highlight is a solid colour that does not depend on the square under it, and each one has a shape as well as a colour:

- **Last move:** solid Solros. **Selected piece:** solid Solros with a Midnatt frame inside the square, so it is not mistaken for the last move.
- **Legal move:** a dot. **Capture:** a ring that stays inside the square (`closest-side` gradients).
- **King in check:** an orange glow (new token `glow`, the brand's Näbb), never red.

## Consequences

- The play screen shows the owl but not the word "Schackugglan" (the kids' choice of C). The wordmark is on Home and the 404 page.
- The artwork is used as supplied. Redrawing or recolouring the owl is out of scope. An icon that is missing from `assets/icons/` is drawn in the same style and called out in the summary. The Meny button needed one (`meny.svg`, three lines).
- The artwork's license is still open. The repo is GPL-3.0-or-later, and `docs/design/README.md` suggests CC BY-SA 4.0 for `docs/design/assets/` if the user wants others to reuse the owl under different terms. This is the user's call and is not decided here.
- `og:image` in `index.html` is an absolute URL on the production host, so e2e tests check only the local icon, manifest and theme-colour URLs.
- Real-tablet checks of the new look join the existing Checkpoint B device check.
