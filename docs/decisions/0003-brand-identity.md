# 0003: Owl brand identity, applied before storage (T8)

Status: **provisional** (2026-12-01) until Checkpoint B2, when the user (ideally with the kids) picks a layout variant from the D5 prototype. The token, font and mood decisions below are settled. The layout of Home and the play side panel is not.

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

## Consequences

- The artwork is used as supplied. Redrawing or recolouring the owl is out of scope. An icon that is missing from `assets/icons/` is drawn in the same style and called out in the summary.
- The artwork's license is still open. The repo is GPL-3.0-or-later, and `docs/design/README.md` suggests CC BY-SA 4.0 for `docs/design/assets/` if the user wants others to reuse the owl under different terms. This is the user's call and is not decided here.
- `og:image` in `index.html` is an absolute URL on the production host, so e2e tests check only the local icon, manifest and theme-colour URLs.
- Real-tablet checks of the new look join the existing Checkpoint B device check.
