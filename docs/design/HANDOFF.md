# Schackugglan brand handoff: implementation brief

You are implementing a new visual identity in the Schackugglan repo: a mascot owl, app icons, favicon, colour and type tokens, interface icons and a social preview image. All artwork is final and lives in this folder. Your job is to wire it into the app cleanly, without changing how the app works.

Read this whole file before you start. Then do Phase 0 and show the plan before writing code.

## What Schackugglan is

A free, open-source Swedish chess coach for kids. It runs entirely in the browser with no backend, no accounts and no tracking. Vite + TypeScript, chessground for the board, Stockfish for the engine, hash routing (for example `#/play`), deployed to GitHub Pages under the base path `/schackugglan/`. Tests: unit (`npm test`), lint (`npm run lint`), types (`npm run typecheck`), build, and Playwright e2e in Chromium and WebKit (`npm run e2e`). GPL-3.0-or-later.

The person who owns the repo is Jonathan. Ask him when this brief says to.

## Hard rules

1. **No third-party requests.** The app promises no tracking. Do not load fonts, icons or anything else from a CDN (no Google Fonts `<link>`). Self-host fonts with `@fontsource/baloo-2` and `@fontsource/nunito` as npm dependencies, imported from the app entry, so Vite bundles them.
2. **Don't change behaviour.** No new features, routes, settings or game logic. Restyle and add imagery only. If a design element needs data the app doesn't have (for example a mood for an event the code never emits), leave it out and list it in your summary.
3. **Keep the base path working.** Every asset URL must resolve under `/schackugglan/` in production and `/` in dev. Use Vite asset imports or `import.meta.env.BASE_URL`/`%BASE_URL%`, never hard-coded root paths. The e2e build uses the real base path, so it is the test for this.
4. **Swedish UI.** All visible text and all `alt`/`aria-label` text is Swedish. Do not rewrite existing copy unless it is needed for an icon-only control's accessible name.
5. **Kids first.** Touch targets at least 48 px. Text contrast at least 4.5:1 (the tokens file notes which colours are decoration-only). Respect `prefers-reduced-motion`.
6. **Don't touch the board or pieces** unless Jonathan says yes in Phase 7.
7. **Use the SVGs as they are.** Do not redraw, simplify or recolour the owl. If you need an icon that isn't in `assets/icons/`, draw it in the same style (24 px grid, 2 px stroke, round caps and joins, `fill="none"`, `stroke="currentColor"`) and say so in your summary.
8. Follow the repo's existing conventions (folder layout, component style, CSS approach, `tasks/todo.md` if it is used for tracking). Keep commits small, one phase per commit.

## What's in this folder

| Path | What it is |
| --- | --- |
| `assets/logo-mark.svg` | The owl, neutral pose. Logo mark and default mascot. |
| `assets/owl-glad.svg`, `owl-tanker.svg`, `owl-hurra.svg`, `owl-oj.svg` | Mascot moods (see Phase 4). |
| `assets/app-icon.svg`, `assets/app-icon-maskable.svg` | App icon (rounded) and maskable variant (full bleed, owl inside the safe zone). |
| `assets/favicon.svg` | Simplified head-only owl for small sizes. |
| `assets/icons/*.svg` | 13 interface icons, `currentColor`, 24×24 viewBox. |
| `assets/png/` | Pre-rendered PNGs: `app-icon-192.png`, `app-icon-512.png`, `app-icon-maskable-512.png`, `apple-touch-icon.png` (180, square, iOS rounds it), `favicon-32.png`, `logo-mark-512.png`. |
| `tokens/brand.css` | CSS custom properties (colour, type, radius, spacing) plus suggested base rules. |
| `public/manifest.webmanifest` | Web app manifest with relative icon paths. |
| `templates/owl-moods.ts` | Reference mood model and event mapping. Adapt, don't paste blindly. |
| `templates/social-preview.html`, `scripts/render-social-preview.mjs` | Renders the social preview and OG image with Playwright and the self-hosted fonts. |
| `reference/overview.png` | Picture of every asset. Look at it before you start. |
| `source/generate.py` | The script that produced the SVGs. Only needed to change the artwork. |

Assumed location of this folder in the repo: `docs/design/`. If Jonathan put it elsewhere, adjust paths.

## Colours and type at a glance

Midnatt `#22306B` (text, primary), Skymning `#5068CF` (decoration), Solros `#FFC53D` (brand ground), Näbb `#FF8A1F` (tiny accents), Vanilj `#FFE9A8` (soft surfaces), Is `#EEF2FC` (page background). Feedback: Gran `#2F9E6E` / text `#1F7A52`, Lingon `#E2445C` / text `#B8283F`. Full list and contrast notes are in `tokens/brand.css`.

Headings: Baloo 2 ExtraBold (800). Body: Nunito 400/600/700. Both are SIL Open Font License, which is compatible with GPL distribution.

## Phase 0: look before you change anything

Read `SPEC.md`, `tasks/plan.md`, `tasks/todo.md`, `index.html`, `vite.config.ts`, `package.json` and the `src/` tree. Run the app (`npm run dev`) and open each route, including `#/play`, at desktop width and at 390 px wide. Take screenshots with Playwright if that helps you see the current state.

Then write a short plan for Jonathan that covers:
- the UI framework (or none) and how styling is done today
- where global styles, the app shell/header and the play screen live
- where coach feedback is produced, and which events exist (good move, mistake, hint, engine thinking, puzzle solved, game over, and so on)
- every existing control that could take an icon, and which icon you would use
- anything in this brief that doesn't fit the codebase, and what you propose instead

Wait for Jonathan's go-ahead before Phase 1.

## Phase 1: icons, manifest and meta tags

- Copy `favicon.svg`, `app-icon.svg` and every file in `assets/png/` into Vite's public directory (normally `public/`). Copy `public/manifest.webmanifest` there too.
- In `index.html` `<head>`, keeping anything already there that still applies:

```html
<html lang="sv">
<link rel="icon" href="%BASE_URL%favicon.svg" type="image/svg+xml" />
<link rel="icon" href="%BASE_URL%favicon-32.png" sizes="32x32" type="image/png" />
<link rel="apple-touch-icon" href="%BASE_URL%apple-touch-icon.png" />
<link rel="manifest" href="%BASE_URL%manifest.webmanifest" />
<meta name="theme-color" content="#FFC53D" />
<meta name="description" content="Gratis schackcoach för barn. Öppen källkod i webbläsaren. Inga konton, ingen spårning." />
<meta property="og:title" content="Schackugglan" />
<meta property="og:description" content="Gratis schackcoach för barn. Öppen källkod i webbläsaren. Inga konton, ingen spårning." />
<meta property="og:image" content="https://jonathananesand.github.io/schackugglan/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
```

  If the repo already handles public URLs another way (Vite also rewrites root-relative public paths in `index.html`), match that. `og:image` must stay absolute.
- Do not add a service worker. The manifest alone is in scope.

Done when: the built site at `/schackugglan/` serves every icon with 200, the tab shows the owl favicon, and an e2e test asserts the favicon, manifest and theme-color tags exist and that their URLs load.

## Phase 2: tokens and fonts

- `npm install @fontsource/baloo-2 @fontsource/nunito`. Import only the weights used: `@fontsource/baloo-2/800.css`, `@fontsource/nunito/400.css`, `600.css`, `700.css`.
- Add `tokens/brand.css` to the app's styles (as a global stylesheet or merged into the existing one). Merge the suggested base rules with what exists; don't override styles chessground relies on.
- Replace existing hard-coded colours and font stacks with the tokens where the mapping is obvious. Where it isn't, list them rather than guess.

Done when: the app uses Baloo 2 for headings and Nunito for body text with no network request to any other origin (check the Network panel or a Playwright request listener), and lint, typecheck and tests pass.

## Phase 3: logo in the app shell

- Move the brand SVGs into the source tree (for example `src/assets/brand/`) so Vite hashes them, and import them as URLs.
- Show the logo lockup where the app currently shows its name (header or start screen): `logo-mark.svg` at 40–56 px in a compact header, 160–240 px on a start or home screen, next to the word "Schackugglan" in Baloo 2 800, Midnatt.
- The logo `<img>` gets `alt=""` when the word "Schackugglan" is visible beside it, otherwise `alt="Schackugglan"`.

Done when: the logo shows on every route without pushing the board below the fold on a 390×844 viewport.

## Phase 4: the coach owl (moods)

Make one small mascot component (or the codebase's equivalent of one) that takes a `mood` and a `size`. `templates/owl-moods.ts` shows the shape of the data. Moods:

| Mood | File | Use for |
| --- | --- | --- |
| `neutral` | `logo-mark.svg` | Default, idle, start of a game |
| `glad` | `owl-glad.svg` | Greeting, good or best move, correct lesson step |
| `tanker` | `owl-tanker.svg` | Stockfish is thinking, a hint is shown |
| `hurra` | `owl-hurra.svg` | Puzzle solved, lesson finished, the child wins or gives mate |
| `oj` | `owl-oj.svg` | Mistake or blunder. Gentle, never scolding |

For a lost game use `neutral` or `glad` with the existing encouraging copy, not `oj`.

Placement: next to the coach's message on the play screen, like a speaker beside a speech bubble. Around 140–180 px on desktop, 72–96 px on a phone. The board keeps its current size; the owl adapts, not the board.

Accessibility: when the owl sits beside coach text, it is decorative (`alt=""` or `aria-hidden="true"`), because the text already says what happened. Elsewhere use the Swedish alt text from `templates/owl-moods.ts`. If the coach message area is a live region today, keep it that way and don't put the image inside it.

Motion (optional): a short hop when the mood changes, at most 250 ms, `transform` only, disabled under `prefers-reduced-motion: reduce`. Preload or import all five SVGs so switching moods never flashes.

Only connect moods to events that already exist. Map them where coach feedback is produced; don't add new engine analysis to detect them.

Done when: unit tests cover the event-to-mood mapping, and an e2e test plays a move on `#/play` and asserts the owl is present and changes mood when the coach reacts (use whatever deterministic hook the existing e2e tests use).

## Phase 5: interface icons

Use the icons on controls that already exist. Mapping:

| File | Control |
| --- | --- |
| `angra.svg` | Ångra (undo move) |
| `vand-bradet.svg` | Vänd brädet (flip board) |
| `tips.svg` | Tips / ledtråd (hint) |
| `ljud.svg`, `ljud-av.svg` | Sound on / sound off |
| `installningar.svg` | Inställningar (settings). Not used on the start screen: there a gear (`src/assets/brand/icons/kugghjul.svg`, drawn in the same style) is the cog link top right, chosen on purpose over the sliders |
| `hem.svg` | Hem / start |
| `tillbaka.svg` | Tillbaka (icon-only back button on the play screen) |
| `stang.svg` | Stäng (the X in the top-right corner of every dialog) |
| `spela.svg` | Spela (play against the computer, new game) |
| `lektioner.svg` | Lektioner (lessons) |
| `pussel.svg` | Pussel / taktik (puzzles) |
| `stjarna.svg` | Stars, ratings, favourites |
| `pokal.svg` | Results, achievements |
| `framsteg.svg` | Progress |

How to render them: they use `currentColor`, so they must be inline SVG (an `<img>` can't inherit colour). Use the codebase's existing approach if it has one; otherwise import with Vite's `?raw` suffix and inline the markup (the files are our own, static and trusted), or use a CSS `mask-image` with `background-color: currentColor`. Pick one approach and use it everywhere.

Rules: keep visible text labels where controls have them today (young kids read icons and words together). An icon-only control must be a real `<button>` with a Swedish `aria-label`, and the SVG inside gets `aria-hidden="true"`. Icons are 24 px in toolbars, 20 px inline with text, and the button stays at least 48×48.

Done when: every mapped control shows its icon, the e2e tests can still find buttons by their accessible names, and no control has lost its name.

## Phase 6: social preview, OG image and README

- Run `node docs/design/scripts/render-social-preview.mjs` (after `npm install`). It writes `docs/design/social-preview.png` (1280×640, for GitHub) and `public/og-image.png` (1200×630, for the `og:image` tag in Phase 1). Make it pass the repo's lint rules; add an npm script such as `"brand:social": "node docs/design/scripts/render-social-preview.mjs"` if that fits the repo.
- Add the logo to the top of `README.md` (`docs/design/assets/logo-mark.svg`, about 120 px wide, `alt="Schackugglan"`).
- Tell Jonathan to upload `docs/design/social-preview.png` under the repo's Settings › General › Social preview. You can't do that step.

## Phase 7 (ask Jonathan first): board colours

Only if Jonathan says yes. Chessground's board can be recoloured with CSS on `cg-board`. A proposal to show him: light squares `#FFF3CF`, dark squares `#7C8DD6`, keeping the default pieces. Before shipping, check that last-move, check, selected-square and legal-move highlights are still clearly visible on both square colours, and screenshot the result for him.

## Final check

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` all pass.
- Screenshots of every route at 1280 px and 390 px look right next to `reference/overview.png`.
- No request leaves the site's own origin.
- Keyboard: every control is reachable with Tab and has a visible focus ring.
- With reduced motion turned on, nothing animates.

## Summary to write at the end

Tell Jonathan what changed, phase by phase; which controls got which icons; which mood events you connected and which you couldn't (and why); any colours or styles you left alone because the token mapping wasn't obvious; any icon you had to draw; and the manual step for the GitHub social preview.

## Out of scope

Service worker or offline mode, dark mode, new screens or routes, changes to copy beyond accessible names, changes to the engine or the coaching logic, and redrawing any artwork.
