# Task List: Schackugglan

See `tasks/plan.md` for architecture, dependency graph and risks. Command names are those planned in `SPEC.md` and exist only after T1.
Size: XS 1 file, S 1–2, M 3–5, L 5–8 (split further if possible). Config-heavy scaffold tasks may touch more files.

---

## Slice 1a: Foundation

- [x] **T1: Toolchain scaffold** (M, config-heavy) — done 2026-12-01
  - Vite + React + TypeScript (strict), Vitest, ESLint, Prettier, scripts `dev`, `build`, `preview`, `test`, `lint`, `typecheck`. Pin versions here.
  - Pinned (exact): Node 24 LTS (`.nvmrc`), vite 8.4.0, react 19.3.1, typescript **6.0.3** (not 7: `typescript-eslint` 8.74 supports TS below 6.1 only; revisit when it supports 7), vitest 5.1.2, eslint 10.16.0, typescript-eslint 8.74.0, prettier 3.10.1.
  - Acceptance: `npm run build`, `test`, `lint`, `typecheck` all pass on a trivial "hello" component with one test. `LICENSE` (GPL-3.0, pending confirmation) and a short `README.md` exist.
  - Verify: run the four commands.
  - Depends on: none
  - Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `src/main.tsx`

- [x] **T2: App shell, i18n, UI kit and tokens** (M) — done 2026-12-01 (HashRouter chosen for GitHub Pages; Nunito Latin subsets self-hosted; Dialog verified in jsdom only, not yet used by a screen)
  - React Router shell, i18next with `sv.json` default and `en.json`, Tailwind v4 semantic tokens (cream, green, amber, radius and spacing scales, rounded font with å/ä/ö), `Button`, `Card`, `Dialog` (Radix), a simple 404/error boundary.
  - Acceptance: switching language changes visible text. No hex values outside the token file. Buttons are at least 48px tall. A test checks that a missing i18n key fails.
  - Verify: `npm test`, visual check at 360 and 1024px.
  - Depends on: T1
  - Files: `src/app/*`, `src/components/Button.tsx`, `src/i18n/*.json`, `src/styles/tokens.css`

- [x] **T3: CI and Pages deploy from a sub-path** (S) — done 2026-12-01. Live at https://jonathananesand.github.io/schackugglan/ (page, JS, CSS and Nunito fonts verified 200 under the sub-path; language switch works in the browser). One workflow `ci.yml` with `check` and `deploy` jobs instead of two files. Also added: project `.npmrc` (public registry only) and a lockfile guard (`scripts/check-lockfile.mjs`, run by `npm run lint`).
  - GitHub Actions: install, lint, typecheck, unit, build on push. Deploy `main` to GitHub Pages. `base` comes from one env var.
  - Acceptance: a push to `main` deploys the hello app to `https://jonathananesand.github.io/schackugglan/` and assets load. A short `docs/deploy.md` walks the user through the one-time GitHub steps (confirm the repo is public, Settings > Pages > Source: GitHub Actions) since they have not used Pages before.
  - Verify: open the deployed URL.
  - Depends on: T2. Claude asks before the first push.
  - Files: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `vite.config.ts`

- [x] **T4: Playwright and Stockfish smoke test on the sub-path** (M) — fail-fast spike
  - Add Playwright (Chromium and WebKit projects). Add the Stockfish lite WASM build to the app, load it in a Web Worker via `BASE_URL`-relative paths, answer `uci`/`isready` and one `go depth 1`. Check the Stockfish build, version and license text.
  - Acceptance: an e2e test against `npm run preview` with the real base path gets a legal best move from the worker. Also works from the deployed Pages URL (manual). Result and any workaround written to `docs/decisions/0001-stockfish-build.md`.
  - Verify: `npm run e2e`.
  - Depends on: T3
  - Files: `playwright.config.ts`, `e2e/engine-smoke.spec.ts`, `src/engine/worker.ts` (throwaway-level), `docs/decisions/0001-stockfish-build.md`
  - Done 2026-12-01: passes in Chromium and WebKit against the `/schackugglan/` preview build, in CI (new `e2e` job, which `deploy` waits for) and against the deployed URL (`E2E_BASE_URL=... npm run e2e`; Pages serves the WASM as `application/wasm`). See `docs/decisions/0001-stockfish-build.md`. `#/engine-check` was a throwaway diagnostics page, replaced by `e2e/engine-play.spec.ts` in T11/T13.

### Checkpoint A
- [ ] CI green (done). Deployed skeleton loads from the sub-path (done). Stockfish worker answers from the deployed build (done). **Human review before T5.**

---

## Slice 1b: Board

- [x] **T5: Chess helpers** (S, TDD)
  - `legalDestinations(fen, square)`, `gameResult(fen/pgn)` (mate, stalemate, draw reasons), `isPromotion(move)`. Thin typed wrappers over chess.js.
  - Acceptance: tests cover castling, en passant, promotion, pinned piece, check evasion, stalemate, threefold and fifty-move.
  - Verify: `npm test -- src/chess`
  - Depends on: T1
  - Files: `src/chess/moves.ts`, `src/chess/result.ts`, tests
  - Done 2026-12-01: `chess.js` 1.4.0 (BSD-2-Clause, exact-pinned). `legalDestinations(fen, square)`, `isPromotion(fen, from, to)` and `gameResult({fen} | {pgn})` returning `ongoing`, `checkmate` (with winner) or `draw` (stalemate, insufficient-material, threefold-repetition, fifty-move). Threefold needs the move history, so it only works from a PGN, not a FEN. Resignation and agreed draws are T16. 22 tests.

- [x] **T6: Adopt chessground: board component, piece set, ADR** (S)
  - The user chose `chessground` (no comparison with `react-chessboard`). Install it, build a thin `Board` React component and a throwaway trial page: tap-to-move, drag, legal-move dots (from T5), flip, touch size, bundle size. Claude tests under Chrome DevTools touch emulation (tablet viewports). Pick the piece set (check license). Record in an ADR.
  - Acceptance: ADR states the choice, reasons, measured bundle sizes and piece-set license, and is marked "provisional until confirmed on a real tablet". The board sits behind one component so it is swappable.
  - Verify: DevTools emulation checks; user tries it on the kids' tablets at Checkpoint B.
  - Depends on: T2
  - Files: `docs/decisions/0002-board-library.md`, `src/features/play/board/*` (component and trial page)
  - Done 2026-12-01: `chessground` 9.2.1, cburnett pieces (GPLv2+), board chunk 67.6 KB (23.2 KB gzip) plus 15.4 KB CSS, lazy-loaded. `Board` takes `fen`, `orientation`, `movableColor`, `lastMove`, `onMove`. Trial page at `#/board-check`, `e2e/board.spec.ts` on five projects. Squares are 60 to 67 px on tablets and 37 px on a 360 px phone. **Chessground is pointer-only, so T7 and T23 need a keyboard and screen-reader path** (see the ADR). Provisional until Checkpoint B.

- [x] **T7: Board and two-player game screen** (M)
  - `Board` component wrapping the chosen library (tap and drag, legal dots, last-move highlight, flip, promotion picker). `useGame` Zustand store around chess.js. Game screen with landscape (board left, panel right) and portrait layouts. Game-over dialog.
  - Acceptance: a full legal game can be played on one device including castling, en passant and promotion. Illegal moves are impossible. No horizontal scroll at 360, 768, 1024, 1440px. Moves are announced in an `aria-live` region. ~~A keyboard and screen-reader way to make a move exists beside the board~~ (dropped at B2: the board is pointer-only by the user's decision, ADR 0003). When a move is held back, for example during promotion, the board is re-set to the real position.
  - Verify: unit tests for the store; Playwright test for a short game (Scholar's mate) and a promotion.
  - Depends on: T5, T6
  - Files: `src/features/play/Board.tsx`, `GameScreen.tsx`, `game-store.ts`, tests, `e2e/play.spec.ts`
  - Done 2026-12-01: `#/play` (linked from the home page as "Spela två"). `zustand` 5.1.0 store (`tryMove` returns moved, promotion or illegal; `newGame`, `flip`; the view is rebuilt from the move list), Swedish and English move sentences in an `aria-live` region, promotion picker, game-over dialog, keyboard move panel. Landscape puts the board left and the panel right, portrait stacks them. Takebacks, resign and draw are T16. 73 unit tests, 45 e2e. The game chunk is 112.9 KB (38.2 KB gzip). The trial page is gone.

### Checkpoint B
- [ ] Full game playable under DevTools tablet emulation. Tests, lint, deploy green.
- [ ] **User real-device check (Android and iPad):** tap-move, drag, promotion picker, flip, nothing too small or hard to hit. Confirms or reverses the T6 board choice. **Human review.**

---

## Slice 1b+: Design identity (D1–D9)

Brief: `docs/design/HANDOFF.md`. Deviations and reasons: `docs/decisions/0003-brand-identity.md`. Restyle and add imagery only: no new features, routes, settings or game logic. One commit per task, made after the user approves it, never pushed without a yes. Every task keeps `npm run lint`, `typecheck`, `test`, `build` and `e2e` green and adds no request to another origin.

- [x] **D1: Brand ADR, glossary and plan amendments** (XS) — done 2026-12-01
  - ADR `0003`, `GLOSSARY.md` (owl, mood, owl event, coach, hint), `SPEC.md` visual direction, this list, T21 and T27 changes.
  - Acceptance: the user approves the amendments. Docs only.
  - Skill: domain-modeling.
  - Files: `docs/decisions/0003-brand-identity.md`, `GLOSSARY.md`, `SPEC.md`, `tasks/*`

- [x] **D2: Icons, manifest and meta tags** (S) — handoff phase 1, done 2026-12-01 (also fixes lint for the handoff's render script by giving it Node and browser globals in `eslint.config.js`)
  - Create `public/` with `favicon.svg`, `app-icon.svg`, every PNG in `docs/design/assets/png/` and `manifest.webmanifest`. `index.html`: `lang="sv"`, icon links, apple-touch-icon, manifest, theme-color, description, Open Graph and Twitter tags, all through `%BASE_URL%`. No service worker.
  - Acceptance: the built site at `/schackugglan/` serves every icon with 200. `e2e/brand.spec.ts` asserts the favicon, manifest and theme-color tags exist and their local URLs load. `og:image` stays absolute and is not fetched by the test.
  - Verify: `npm run e2e`.
  - Depends on: D1
  - Files: `public/*`, `index.html`, `e2e/brand.spec.ts`

- [x] **D3: Tokens and fonts** (M) — handoff phase 2, done 2026-12-01. Brand palette on the existing semantic names, no new tokens (the feedback green and red are not needed yet, and red is banned for mistakes). `@fontsource/baloo-2` 5.3.0 (OFL-1.1), Latin and Latin Extended 800 only (34 kB), headings through a base rule. Left alone because the mapping is not obvious: the radius scale (brand 12/20/28 px vs ours 8/12/16/24), the brand type scale (18 px body), the board colours (D9), and the `--su-*` link and wing colours (no links or wing-coloured controls exist yet).
  - Remap `src/styles/tokens.css` to the brand palette using the existing semantic names, adding semantic tokens where the brand needs more (feedback green, soft surface). Add `@fontsource/baloo-2` 800 (Latin) for headings and keep the variable Nunito. List hard-coded colours or fonts that have no obvious mapping instead of guessing.
  - Acceptance: `tokens.test.ts` still passes and covers the new pairs at 4.5:1 or better. An e2e request listener sees no request to another origin. Before and after screenshots of every route at 1280 and 390 px.
  - Verify: `npm test`, `npm run e2e`, screenshots.
  - Depends on: D1
  - Files: `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `package.json`, `e2e/brand.spec.ts`

- [x] **D4: Logo lockup in the shell** (S) — handoff phase 3, done 2026-12-01. Home (160 to 208 px owl, word is the `h1`), play aside (48 px, above the page title) and the 404 page. Vite inlines the small SVG as a data URI, so there is no extra request. The throwaway `#/engine-check` page has no logo.
  - `BrandMark` component (owl SVG imported as a hashed URL, word "Schackugglan" in Baloo 2 800, Midnatt). Owl hero on Home (160 to 240 px). Compact logo (40 to 56 px) beside the `h1` in the play aside. `alt=""` when the word is visible beside it.
  - Acceptance: the logo shows on every route and the board does not move on a 390×844 viewport.
  - Verify: screenshots at 390×844 and 1280, e2e.
  - Depends on: D3
  - Files: `src/assets/brand/*`, `src/components/BrandMark.tsx`, `src/app/HomePage.tsx`, `src/features/play/GameScreen.tsx`

- [x] **D5: Prototype, kid-appeal variants** (M, throwaway) — new, built 2026-12-01 on branch `prototype/kid-appeal` (commit `fcf7070`, never merged). Run it with `git switch prototype/kid-appeal && npm run dev` and open `#/` or `#/play` with `?variant=A`, `B` or `C`. A: owl beside a speech bubble. B: sunny Solros panel with the owl peeking over its edge. C: board first, owl and three round buttons as a slim strip. A bottom bar cycles the layouts (or use ← →) and swaps the board between green-and-cream and the handoff's blue-and-yellow. Waiting for the verdict at B2.
  - Three radically different variants of Home and the play side panel, switchable with `?variant=`. They differ in owl size and placement, speech-bubble style and how playful the layout is, and can show both board colourings so D9 is decided on what it looks like. Lives on a throwaway branch, not main. The user, ideally with the kids, picks one.
  - Acceptance: one command starts it. The verdict and the question it answered go into ADR 0003 and the commit. Main keeps only the chosen variant's decisions.
  - Skill: prototype (UI branch).
  - Depends on: D4

### Checkpoint B2: design chosen
- [x] **User picks a variant** — done 2026-12-01 after the kids tried it: Home B, play C with the green board, one Meny button, keyboard move panel removed. ADR 0003 is accepted. D6, D7, D9 and the new D10 build the winners.

- [x] **D6: Owl component and moods** (M, TDD) — handoff phase 4, done 2026-12-01. Mood wired in play (`neutral` → `hurra` on mate, `glad` on a draw), `glad` on Home. `tanker` and `oj` exist and are not wired: there is no engine or hint yet, and `oj` would flag a child's move as wrong.
  - `Owl` takes `mood` and `size`, imports all five SVGs so switching never flashes, and sets `data-mood`. Event-to-mood mapping as a pure function: `neutral` in play, `hurra` on checkmate, `glad` on Home and a drawn game, nothing for ordinary moves. Placed beside the status text, not inside the live region (sizes are set by the chosen layouts in D10). A hop of at most 250 ms on a mood change, `transform` only, off under `prefers-reduced-motion`. Alt text through i18n, decorative beside text.
  - Acceptance: unit tests cover the mapping. An e2e plays Scholar's mate by tapping the board and asserts the owl goes from `neutral` to `hurra`. `tanker` and `oj` exist but are unconnected, and the summary says why.
  - Verify: `npm test`, `npm run e2e`.
  - Skills: tdd, codebase-design.
  - Depends on: B2
  - Files: `src/components/Owl.tsx`, `src/features/play/owl-mood.ts`, `src/i18n/*.json`, tests, `e2e/play.spec.ts`

- [x] **D7: Interface icons** (S) — handoff phase 5, done 2026-12-01. `Icon` and the four icons are in; the controls that show them are built in D10. `meny.svg` is drawn by us (the set had no menu icon): three 2 px lines on the 24 px grid, round caps, `currentColor`, like the supplied icons.
  - One `Icon` component that inlines the SVG with `?raw`, `aria-hidden`, 20 px inline or 24 px in toolbars. Mapping: Home "Spela två" and "Nytt parti" use `spela`, "Vänd brädan" uses `vand-bradet`, "Till startsidan" uses `hem`, and the Meny button uses `meny`, a three-line icon drawn for this task in the same style because the set has none. Visible labels stay and buttons stay at least 48×48. No `pokal` or `stjarna` yet. Icons for controls that do not exist yet are not added.
  - Acceptance: every mapped control shows its icon, e2e finds the same buttons by the same names, no control lost its name.
  - Verify: `npm run e2e`, screenshots.
  - Skill: codebase-design.
  - Depends on: B2
  - Files: `src/components/Icon.tsx`, `src/assets/brand/icons/*`, `GameScreen.tsx`, `HomePage.tsx`, `NotFound.tsx`

- [x] **D8: Social preview, OG image and README** (S) — handoff phase 6, done 2026-12-01. `npm run brand:social` uses the variable Nunito file. The user still has to upload `docs/design/social-preview.png` on GitHub.
  - `npm run brand:social` renders `docs/design/social-preview.png` and `public/og-image.png`, pointed at the variable Nunito file and passing the repo's lint. Logo at the top of `README.md`. Tell the user to upload `social-preview.png` under GitHub › Settings › General › Social preview.
  - Acceptance: both images exist at the right sizes, `og-image.png` is served from the built site, lint passes.
  - Depends on: D2, D3
  - Files: `package.json`, `docs/design/scripts/render-social-preview.mjs`, `public/og-image.png`, `README.md`

- [x] **D9: Board colours** (S) — handoff phase 7, done 2026-12-01. The kids first liked green, but the user then decided blue and yellow fits the brand better. Highlights reworked as solid colours with shapes, capture ring kept inside the square, new `glow` token for check. Checked on screenshots: selected, last move, legal dots, capture ring (pawn and queen) and check, on cream and blue squares.
  - Recolour `cg-board` (the brief proposes `#FFF3CF` light and `#7C8DD6` dark) through tokens. Check that last-move, check, selected-square and legal-move highlights are clearly visible on both square colours. Screenshots for the user. The pieces stay.
  - Acceptance: highlights are visible on both colours and use shape as well as colour.
  - Depends on: B2
  - Files: `src/styles/tokens.css`, `src/features/play/board/board.css`

- [x] **D10: Build the chosen layouts** (M) — new, from the B2 verdict, done 2026-12-01. Also: the tagline lost its full stop (user), and dialogs now sit above the board pieces (they were drawn on top of every dialog, a bug from before this task).
  - Home B: full-bleed Solros with the checker, `Owl` (glad) beside a huge title, one big play button, language switch. Home moves out of the centred `AppShell`. Play C: the board takes the room, the aside is a slim strip (owl, speech bubble with the `aria-live` status, one Meny button). The Meny dialog holds Vänd brädan, Nytt parti and Till startsidan. `MoveInput` and its i18n strings are deleted. `BrandMark` shrinks to the compact lockup used on the 404 page. e2e tests move through taps instead of the keyboard panel.
  - Decisions from the user's review of the prototype: the owl is larger than in the prototype (about 112 px on a phone, about 160 px beside the board), the Meny dialog holds exactly Vänd brädan, Nytt parti and Till startsidan, and there is one Meny button. The play screen shows the owl but no wordmark. Status text sits in a speech bubble with its tail towards the owl. Home leaves `AppShell` and the big play button becomes an `xl` Button size. e2e: a shared `e2e/helpers.ts` taps squares (as `board.spec.ts` already does), the "Nytt parti" clicks go through the Meny, and the drop-down test goes.
  - Acceptance: no horizontal scroll at 360, 768, 1024, 1440 and 740×360. Whole board visible in landscape. Every button 48 px or more. The status stays in one `aria-live` region and the owl is outside it. Owl goes `neutral` to `hurra` on Scholar's mate. No request leaves the origin.
  - Verify: `npm test`, `npm run e2e`, screenshots at 1280, 1024 and 390.
  - Depends on: D6, D7
  - Files: `src/app/*`, `src/features/play/*`, `src/components/BrandMark.tsx`, `src/i18n/*.json`, `e2e/*`

### Final check and summary
- [ ] All five commands pass. Screenshots of every route at 1280 and 390 px next to `docs/design/reference/overview.png`. No request leaves the origin. Every control reachable by Tab with a visible focus ring. Nothing animates under reduced motion. A summary phase by phase: icons per control, mood events connected and not, colours left alone, icons drawn, the GitHub social-preview upload. **Human review before T8.**

---

## Slice 1c: Profiles and storage

- [x] **T8: Storage layer and migrations** (M, TDD) — done 2026-12-05. `openDb()` returns an `IDBDatabase`, repos take the db first and reject with `StorageError` (`quota`, `blocked` or `unavailable`; no `indexedDB` is `unavailable`). `profiles-repo` has list, get, create, update and delete; delete also removes that profile's `games` and `progress` rows. Profile ids are auto-increment numbers, so the Slice 4 backup import must keep or remap them. `fake-indexeddb` still needs a line in `docs/credits.md` at T22.
  - IndexedDB schema v1 (profiles, settings, games, progress placeholders), repository functions, migration runner with a tested v0→v1 and a stub for future versions. Use `fake-indexeddb` in tests.
  - Acceptance: CRUD tests pass. A migration test shows data survives a version bump. Storage errors surface as typed errors (quota, blocked, unavailable).
  - Verify: `npm test -- src/storage`
  - Depends on: T1
  - Files: `src/storage/db.ts`, `schema.ts`, `profiles-repo.ts`, `migrations.ts`, tests

- [x] **T9: "Vem spelar?" profiles** (M) — done 2026-12-05. Routes `#/profiles` (picker) and `#/profiles/new` (form); a chip on the start page shows the active player. `useProfiles` store (`src/features/profiles/profiles-store.ts`) has `load`, `create` and `select`, and `activeProfile(state)` reads the active one. The active id lives in `localStorage` via `device-prefs`, so it works without IndexedDB. Six drawn avatars: groda, katt, pingvin, igelkott, panda, val. The app still opens on the start page: nothing sends a child to the picker first, and the play flow does not use the active profile yet. Rename and delete are covered by T9b. New dev dependency `@axe-core/playwright` (T23 can reuse it).
  - Profile picker with two avatar tiles (name plus animal). First-run creation flow (name, animal). Active profile in the store. Loading, empty and error states (including "storage unavailable, you can still play but nothing is saved").
  - Acceptance: two profiles can be created, survive reload and be switched. No passwords. 48px tiles. Axe passes.
  - Verify: Playwright test for create, reload, switch.
  - Depends on: T2, T8
  - Files: `src/features/profiles/*`, `src/assets/avatars/*`, `e2e/profiles.spec.ts`

- [x] **T9b: Profile in the game, edit and delete** (S) — done 2026-12-05, added after trying T9. In a game against the computer the bottom bar shows the active profile (falls back to "Du"); in a two-player game the bars stay Vit and Svart. Each picker tile has a pencil that opens `#/profiles/:id/edit` (rename, change animal; the form is shared with create). Delete is on the edit screen under "För vuxna": a 3 s hold, then a confirm dialog; deleting the active profile makes nobody active. The hold logic is `src/components/useHold.ts` and `HoldButton.tsx`, for T10 to reuse. A plain activation (screen reader) does nothing by design: T23 should check how a screen-reader user gets past the hold.
  - The player bar on the game screens shows the active profile's avatar and name instead of "Du" and the generic icon; with no active profile it falls back to "Du". The opponent bar and game logic are unchanged. An edit action on the picker lets the child rename and change animal (same name rules as creation). Delete is behind a "hold for 3 seconds" gate (works with touch, mouse and keyboard) and a confirm dialog; deleting the active profile makes nobody active.
  - Acceptance: a quick tap on the gate does not open it, a 3 s hold does, it is keyboard-operable. Rename and animal change persist across reload. Delete removes the profile and its games and progress after confirmation, and only that profile. The game bar shows the active profile and falls back to "Du". Axe passes, tiles 48px, nothing animates under reduced motion.
  - Verify: unit test for the hold logic with fake timers, component tests, Playwright test for rename and delete and for the bar.
  - Depends on: T9
  - Files: `src/features/profiles/*`, `src/features/play/PlayerBar.tsx`, `src/components/` (hold button), `e2e/profiles.spec.ts`

- T10 (Parent gate and Parent area skeleton) is deferred to Slice 1g, just before T22. The hold-gate logic itself moves to T9b: T10 reuses it. See below.

### Checkpoint C
- [ ] Two profiles persist across reload. **Human review.**

---

## Slice 1d: Opponent

- [x] **T11: Engine worker and typed wrapper** (M) — done 2026-12-01. `createEngine` takes a transport (`workerTransport` for the real worker, `fakeStockfish` for tests), `FakeEngine` is the test double for code that uses an engine. Errors are `EngineError` with code `timeout`, `crashed`, `disposed` or `no-move`; a failed worker is dropped and the next question starts a new one. The throwaway `#/engine-check` page and `smoke.ts` are gone; `e2e/engine-play.spec.ts` covers the real engine on the sub-path build.
  - Productionize the T4 spike: `Engine` interface (`init`, `bestMove(fen, {skill, depth, movetimeMs})`, `evaluate(fen, depth)`, `dispose`), UCI parsing, request queue, timeout, lazy init, crash recovery. A `FakeEngine` for tests.
  - Acceptance: wrapper tests against the fake. e2e gets a legal move from the real engine. Failure (worker error, timeout) rejects with a typed error and a later retry works.
  - Verify: `npm test -- src/engine`, `npm run e2e`.
  - Depends on: T4
  - Files: `src/engine/engine.ts`, `uci.ts`, `worker.ts`, `fake-engine.ts`, tests

- [x] **T12: Level definitions and move chooser** (M, TDD) — done 2026-12-01. Strength is a shallow search plus a known mistake chance, not Stockfish's Skill Level (kept in the `Engine` API, unused by the levels). A mistake picks among the engine's own candidates inside a centipawn window, weighted toward the worse-looking ones. Level names: Mus, Kanin, Räv, Björn, Lejon (provisional).
  - Five animal-named levels as data (Skill Level, depth cap, movetime, mistake chance, blunder style). `chooseMove(engine, fen, level, rng)`: asks for several candidate lines (MultiPV) and, with the level's mistake probability, picks a plausible-but-worse move (not a random legal move), never hanging the king into mate-in-1 at level 1 unless "mistake" fires. Seedable RNG.
  - Acceptance: with a fake engine and a fixed seed, mistake frequency matches the level's setting within tolerance. Every returned move is legal.
  - Verify: `npm test -- src/engine/levels`
  - Depends on: T11
  - Files: `src/engine/levels.ts`, `choose-move.ts`, tests

- [x] **T13: Play against the engine** (M) — done 2026-12-01. `/play` opens the new-game dialog first (level or friend, colour). Engine failure shows an inline panel with Try again and Play with a friend. Owl moods: `tanker` while the engine thinks, `oj` when it fails. The home button now says "Spela" (was "Spela två").
  - New-game dialog (level, colour; board flips for Black). Engine reply after each move with a "thinking" indicator. "Ugglan vaknar…" skeleton while the engine loads. Engine failure shows a friendly error with Retry and a "play with a friend instead" option.
  - Acceptance: a full game vs each level works. Engine loads lazily (initial bundle excludes it: check with a build-size test). Failure state reachable in e2e by blocking the worker.
  - Verify: Playwright (play a few moves vs level 1, simulate engine failure), bundle check.
  - Depends on: T7, T12
  - Files: `src/features/play/NewGameDialog.tsx`, `use-engine.ts`, `GameScreen.tsx`, `e2e/engine-play.spec.ts`

- [x] **T14: Strength simulation** (S) — done 2026-12-01. `npm run sim:levels` (flags `--games`, `--levels`, `--seed`, `--concurrency`). Thresholds are in `THRESHOLDS` at the top of the script. A game still going after 100 plies counts as a draw: longer games are king-and-pawn shuffles in which nothing can be hung, which diluted the en-prise rate. Result at 50 games, seed 1: level 1 vs weak +6 =42 -2 (loses or draws 88%, en prise on 33% of turns); level 2 beats 1 at 100%, 3 beats 2 at 79%, 4 beats 3 at 76%, 5 beats 4 at 71%.
  - `npm run sim:levels`: plays N games per level against the scripted weak opponent from the spec and between adjacent levels, prints win/draw/loss and en-prise rates.
  - Acceptance: the spec's measurable criteria are evaluated and printed as pass/fail. Thresholds are in one config. Levels 1–5 are strictly ordered.
  - Verify: run the script; paste results into the PR/commit message.
  - Depends on: T12
  - Files: `scripts/sim-levels.ts`, `src/engine/levels.ts` (tuning)

### Checkpoint D
- [x] Measurable level criteria pass in simulation (see T14). Engine reply time under DevTools 4x CPU throttling on the preview build: 50 to 250 ms per reply at levels Mus and Lejon, cold start included. A real tablet will be slower.
- [ ] **User real-device check:** a kid plays a game vs level 1 on a real tablet. Is the engine fast enough, and is level 1 beatable? Levels stay provisional until then. **Human review, tune levels with the kids' feedback.**

---

## Slice 1e: Game lifecycle

- [ ] **T15: Autosave, resume and finished games** (M)
  - **Status 2026-12-10: not built.** Nothing writes the `games` store, so closing the tab loses a game in progress. When this is built, the backup (`src/features/settings/backup-repo.ts`, T42) must start saving finished games: its format number goes to 2, and the importer today refuses a file with games in it.
  - Persist the unfinished game (FEN/PGN, colour, level, undo history) after every move, per profile. Resume prompt on start. Keep a short list (last 20) of finished games with result.
  - Acceptance: reload mid-game resumes the same position for the same profile and not for the other. Finished games listed. Storage failure does not break play.
  - Verify: Playwright (play, reload, resume; switch profile).
  - Decide before building: the profile list is read once per tab and never refreshed (no `storage` event handling), and `PlayPrefs` in `device-prefs.ts` are device-wide while SPEC.md:21 says opponent level is per profile. Also: in a game for two people the active profile is White and the other bar says "Kompis"; two siblings sharing the tablet should be able to pick a second profile for the other bar, so a finished game can be filed under both.
  - Depends on: T8, T13
  - Files: `src/storage/games-repo.ts`, `src/features/play/game-store.ts`, `ResumeDialog.tsx`, `SavedGames.tsx`, `e2e/resume.spec.ts`

- [ ] **T16: Resign, draw offer, new game and free takebacks** (M)
  - **Status 2026-12-10: partly built.** Free takebacks work. Resign, draw offer, the new-game flow and stored results do not exist.
  - Buttons with confirm dialogs. Takeback undoes the last move pair (or last move if the engine has not replied). Draw offer uses the rule in plan Open Question 1. Results stored.
  - Acceptance: takeback is always available, unlimited, and works after a resume. Resign ends the game without negative wording. Draw offer behaves per the rule.
  - Verify: unit tests for the takeback logic, Playwright for the flows.
  - Depends on: T15
  - Files: `src/features/play/game-store.ts`, `GameActions.tsx`, `engine/draw-policy.ts`, tests

### Checkpoint E
- [ ] Close and reopen resumes the correct profile's game. **Human review.**

---

## Slice 1f: Hints

- [x] **T17: Detectors** (M, TDD) — done 2026-12-05. T18: import from `src/chess/detectors` (`index.ts`); all four take a FEN and a `Side` (`'white' | 'black'`, same as `PositionInfo.turn`) and throw on an invalid FEN.
  - `hangingPieces(fen, side): HangingPiece[]` with `{ square, piece, attackers: Square[] }`: pieces of `side` that the other side can win material from. Hanging means attacked with no legal recapture, or attacked by a cheaper piece (a defended rook attacked by a pawn hangs; an equal trade does not). The king is never listed. It ignores whose turn it is, so it answers "what could the opponent take?" both on the kid's turn and right after the kid has moved (the Coach check in T20). "Under-defended by count" (two attackers, one defender) is not detected.
  - `freeCaptures(fen, side): FreeCapture[]` with `{ from, to, promotion?, captured, target }` (`target` is the taken piece's square, differs from `to` only for en passant): captures that win material at once (no legal recapture, or the taken piece is worth more than the capturer).
  - `mateInOne(fen, side): MoveSquares[]` and `checksAvailable(fen, side): MoveSquares[]` with `{ from, to, promotion? }`. Checks include discovered checks and mating checks, and do not judge safety (the checking piece may be taken at once).
  - **Semantics T18 and T20 must know.** The three move-based detectors (`freeCaptures`, `mateInOne`, `checksAvailable`) return `[]` when `side` is not the side to move, and also in a finished position. For a "missed mate in 1" check, run `mateInOne` on the position before the kid's move. Everything is judged with legal moves, so a pinned defender does not protect and a pinned attacker does not threaten. Results are sorted (squares, or from/to/promotion), so the first element is a stable pick. A promoting move appears once per promotion piece (`q`, `r`, `b`, `n` each their own entry), so prefer `promotion: 'q'` or de-duplicate by `from`/`to` before highlighting.
  - Files are in `src/chess/detectors/` (not flat in `src/chess/`) so that `npm test -- src/chess/detectors` finds the tests. `fixtures.ts` holds the FEN tables (13 to 17 each, with traps); the captures, mate and checks detectors share `position.ts`. 59 tests.
  - Pure functions over FEN in `src/chess/`: `hangingPieces(fen, side)` (attacked and undefended or attacked by a lesser piece), `freeCaptures(fen, side)`, `mateInOne(fen, side)`, `checksAvailable(fen, side)`. Each returns squares and moves, not strings.
  - Acceptance: fixture-based tests for each detector including false-positive traps (pinned defender, protected piece, equal trade). Ten or more fixtures per detector.
  - Verify: `npm test -- src/chess/detectors`
  - Depends on: T5
  - Files: `src/chess/hanging.ts`, `mate.ts`, `checks.ts`, `fixtures.ts`, tests

- [x] **T18: Hint tier logic and Swedish templates** (M, TDD) — done 2026-12-05. T19: `import { getHint, HINT_SEARCH, type Hint, type HintTier } from 'src/features/coach/hints'` (`HintMessageKey` is exported from there too). A plain async function: no React, no store, no state.
  - `getHint(fen: string, side: Side, tier: 1 | 2 | 3, engine: Engine): Promise<Hint>` with `Hint = { tier, messageKey, squares: Square[], move?: MoveSquares }`. `side` is the kid's colour and must be the side to move (it is, when the kid pulls a hint). `move` is `{ from, to, promotion? }`, the same shape the detectors return, ready to hand to the board.
  - **Each call stands alone.** Tiers escalate only because T19 calls again with the next tier. Nothing is remembered, so T19 owns "which tier is next" and resets it after a move. Asking for tier 3 first is fine. Tiers 1 and 2 never touch the engine and cannot fail (they throw only on an invalid FEN). Only tier 3 asks the engine, once.
  - **`messageKey`**: a key for `t(hint.messageKey)` (typed as the union `HintMessageKey`, so no cast). The text is a short question, no interpolation values needed. Tier 1 asks ("Är någon av dina pjäser i fara?"), tier 2 says what to look at and asks ("Titta på de markerade rutorna. Kan motståndaren ta något där?"), tier 3 is always `coach.hint.tier3.move` ("Vill du prova det här draget?"). Put it in the owl bubble and the `aria-live` region as is.
  - **`squares` per tier.** Tier 1: always `[]` (a question, nothing marked). Tier 2: the squares to mark, sorted and without duplicates, `[]` when no detector fired (the generic tier 2 message then asks the kid to look at their own pieces, so mark nothing). Which squares depends on the topic: mate in 1, the squares of the pieces that can mate; hanging, the endangered own pieces; free capture, the enemy pieces that can be taken (not the capturer); check, the pieces that can give check. Tier 2 never shows where to move. Tier 3: `[move.from, move.to]`, for a highlight or an arrow.
  - **Topic order** (first that fires wins, used for both the question and the squares): mate in 1, own piece in danger (`hangingPieces`), free capture, check available, else generic. Messages: `coach.hint.tier{1,2}.{mate,hanging,capture,check,generic}` and `coach.hint.tier3.move`, in `sv.json` and `en.json` under `coach.hint`. T20 can add its keys under `coach.` and `src/features/coach/templates.test.ts` scans the whole `coach` subtree of both languages for grading words (fel, misstag, dålig, bra, bäst, oj, wrong, mistake, bad, good, best, ...; a word counts if it starts with one of them), so add a banned word there if you think of one.
  - **Tier 3 and errors.** `engine.candidates(fen, { depth, movetimeMs, multiPv })` with the numbers in the exported `HINT_SEARCH` (depth 8, 1000 ms, 5 candidates, 100 cp loss limit). The first candidate that is legal and rated no more than a pawn (`maxLossCp`) below the best line wins; if none passes the first legal one is used, and if the engine gives nothing legal at all the first legal move of the position is used. So tier 3 always yields a legal `move` when it resolves. It rejects instead of resolving in two cases: the engine's own `EngineError` (`timeout`, `crashed`, `disposed`) passes through unchanged, and `EngineError('no-move')` is thrown when `side` has no legal move (game over, or not its turn), without asking the engine. T19 should catch the rejection, keep the kid on the tier they had and show nothing alarming (for example the calm default line); the engine restarts by itself on the next question. An invalid FEN throws a chess.js error from any tier.
  - Not done on purpose: the "does not lose material" check is the engine's own score for each candidate (MultiPV lines at depth 8), so it is a guard against a bad or unordered list rather than a second opinion on the best move. Tier 3 does not try to match the tier 2 area: the engine's safe best move may differ from the highlighted piece.
  - Tests: `src/features/coach/hints.test.ts` (tiers per detector, escalation, tier 3 fallbacks, errors, a seeded property test over 120 random games against four fake engines including garbage and backwards ones) and `templates.test.ts` (banned words in both languages, keys exist in both). 30 tests.
  - `getHint(fen, side, tier, engine)` returns `{ tier, messageKey, squares, move? }`. Tier 1: question template chosen by the first detector that fires, else generic. Tier 2: highlight squares. Tier 3: engine move, which must be legal and must not lose material at a short fixed depth (else next candidate). Templates added to `sv.json` and `en.json`.
  - Acceptance: tier 3 always returns a legal move in positions with at least one legal move (property test over random positions with the fake engine). Tiers escalate only when asked. No template says "fel" or "misstag".
  - Verify: `npm test -- src/features/coach`
  - Depends on: T17, T11
  - Files: `src/features/coach/hints.ts`, `templates.ts`, `sv.json`, `en.json`, tests

- [x] **T19: Tips button UI and board highlights** (M) — done 2026-12-05. T20: the store flag is `owlHelps` (`useGame`, default false). `newGame(opponent, { owlHelps })` sets it and every new game decides it again (an omitted option means off); `playWithFriend` keeps it. "Spela igen" in `ResultPanel` passes the current value on, so a rematch keeps the choice: the setup screen must pass `{ owlHelps }` from its switch when it calls `newGame`. The e2e hook `window.__schackugglan.loadGame({ pgn, opponent, owlHelps })` sets it too (the pgn may stop halfway, to look at a position).
  - **Where things are.** `src/features/coach/`: `useHints.ts` (hook: which tier is next, resets on a new `resetKey`, ignores late answers, dismiss), `CoachCorner.tsx` (the `<aside>`: owl, bubble, Tips and Stäng), `OwlBubble.tsx`, `HintButton.tsx`, `hint-text.ts` (tier 3 move in words). `GameScreen.tsx` owns the wiring: `useHints({ fen, side: view.turn, resetKey: moves, enabled: canAsk, getEngine: hintEngine })`, `<Board marks=…>` and `<CoachCorner …>`. Hints reuse the one lazy engine: `hintEngine()` in `engine-player.ts`. Tiers 1 and 2 never wake it (`useHints` hands `getHint` a wrapper that asks `getEngine()` only when tier 3 queries it), so a game for two with help on still downloads no Stockfish until the first tier 3. The first-screen bundle is unchanged.
  - **Bubble and mood: how T20 plugs in.** `CoachCorner` takes `mood` (from `moodForGame(view.result, { thinking, engineFailed })` in `GameScreen`; it shows `tanker` itself while tier 3 is worked out) and `line` (the calm line, computed as `calmLine` in `GameScreen`: the result title when the game is over, "{{animal}} tänker …" while the animal thinks, else `describeMove(t, view.last, who)`, with `who` the animal or "Du" in a game against the computer and the colour in a game for two, else `coach.line.start`). The text of a hint is `message` inside `CoachCorner` (`failed` gives `coach.line.hintFailed`, a hint gives its template, tier 3 adds the move in words), and `OwlBubble` shows `message ?? line`. For a speak-up or a cheer, T20 passes `notice={{ text, mood? }}` to `CoachCorner` (already built and tested in `CoachCorner.test.tsx`): the text replaces the calm line and is read out through the one live region, the mood (`glad` for a cheer) replaces the game's, and a hint the child asks for wins over it. T20 owns when the notice is set and cleared (suggested: set it after the kid's move, clear it on the next move, like a hint), and any "Försök igen" button it wants next to Tips. Keep the owl wording free of the banned words (the `coach.*` test scans). Keys added: `coach.tips.{button,more,close}`, `coach.line.{start,thinking,hintThinking,hintFailed}`, `coach.hint.move`.
  - **Live region.** One `aria-live="polite"` region in the owl corner, in `OwlBubble`: it holds only the hint message (and later speak-ups). The calm line is plain text in the bubble and is not announced, because the player bars (`PlayerBar`, which stay as they are) already announce every move, so no move is read twice. The tier 3 text carries the suggested move in words ("Flytta damen från h5 till f7.") so the arrow is not the only way to learn it. The owl image is `alt=""`.
  - **Board highlight API** (`board/Board.tsx`, ADR 0002 updated): `marks?: { squares?: readonly string[]; move?: readonly [from, to] }`. `squares` get a dark ring plus a yellow ring (`square.hint-square` in `board.css`, works on both square colours, no red); `move` rings both squares and draws one arrow in the text colour with chessground's white edge. Compared by content, so a new object with the same squares does not redraw. Nothing from chessground leaks out.
  - **Behaviour decided here.** Tips goes tier 1, 2, 3, then is spent (`aria-disabled`, dimmed, focus stays). The label is "Tips" first, then "Mer tips". Stäng (the secondary button, shown while a hint or the failure line is up) takes the hint away and the next tap starts again at tier 1 (nothing is kept across a dismiss). Any move, by either side, and any new game wipes the hint (`resetKey` is the store's `moves` array, which every move and `newGame` replace, so the same position coming back also starts clean). A tier 3 answer that arrives after a move or a dismiss is thrown away. The Tips button is truly `disabled` while the computer is to move or thinking, while the game is over, while the engine has failed and while the promotion dialog is open. A failing tier 3 (engine error, timeout, worker will not start) keeps the tier and its marks and puts `coach.line.hintFailed` in the bubble; the next tap tries tier 3 again.
  - **Layout** (screenshots in `/tmp/schackugglan-coaching/screens/t19-*.png`). On an upright screen the corner is a row (owl 80 px, bubble) over a row of buttons, under the board; in landscape it is a 240 px column (owl 144 px, 64 px on short screens, over the bubble) beside the board. Its room is taken off the board's own limit in `board.css` (`--coach-w`, `--coach-h`, 0 when the owl is not there, so with the switch off nothing differs). Measured: the board is exactly as large with and without the owl at 1280x800 (608), 740x360 (200) and 390x844 (352), asserted in `e2e/hints.spec.ts`. On a very short upright screen (360x640) the board goes from 320 to 280, because the corner and the room above for the back arrow need it; the same would hold in portrait on a tablet. When the result is shown beside the board (`SIDE_PANEL`, now in `layout.ts`) the corner steps aside to make room for the panel; otherwise (sheet) it stays, with the owl in `hurra` or `glad`, and the sheet covers it until the child folds it. `GameScreen.test.tsx` and `useHints.test.tsx` carry the unit tests; `e2e/hints.spec.ts` (chromium and webkit) the three tiers on a mate-in-one position with the real engine, play of the suggested move, nothing unprompted, axe at every tier, one live region.
  - (Original ticket text follows.)
  - Decided 2026-12-05: the Tips button, the owl and the speech bubble are shown only when "Ugglan hjälper mig" is on, and then the owl and bubble are visible for the whole game (user: "always visible when the toggle is on", like the coach on chess.com, but never grading a move) (see SPEC.md, "Hints (Coach)"). T19 adds the game-store flag `owlHelps` (default false, set by `newGame`, and by the e2e hook) and everything that depends on it. The switch itself, its storage and the setup screen row are T20. The switch is set at setup only and is never toggled mid-game (user decision: turning help on halfway is too easy a way to stop trying), so there is no owl button for it on the board. `HANDOFF-start-and-play.md` says the play screen has no owl: that was for that handoff only. With the switch off the play screen must be pixel-identical to today (T20 later adds the always-on Ångra button). With it on, the owl and bubble must not shrink the board at 1280×800, 740×360 and 390×844 (screenshots for the user).
  - The bubble always holds a line. Default line (no hint, no speak-up): a calm fact about the game from the existing narration (`describe.ts`: "Din tur", "Räven flyttade hästen till f3", while the engine thinks "Räven tänker…"), so the owl showing up never signals a problem. A hint message replaces it until the kid moves, then the default line returns. Owl mood comes from the existing `owl-mood.ts` events (`tanker` while the engine thinks, `hurra` on mate, `glad` on a draw) and stays `neutral` otherwise. One `aria-live` region only: do not announce the same move twice (the player bars and any existing status already carry the narration; decide which one stays and say so in the done note). The owl itself is decorative (`aria-hidden`).
  - "Tips" button, tier progression (ask again for more), owl speech bubble with the message, board highlight for tier 2 and arrow or highlight for tier 3, `aria-live` announcement, dismissible. Hint state resets after a move.
  - Acceptance: hints never appear unprompted. A kid can reach tier 3 with three taps and the suggested move can be played. No red styling. Axe passes.
  - Verify: Playwright (three tiers on a known position).
  - Depends on: T18, T13
  - Files: `src/features/coach/HintButton.tsx`, `OwlBubble.tsx`, `src/features/play/Board.tsx` (highlight layer), `e2e/hints.spec.ts`

- [x] **T20: Coach toggle** (M) — done 2026-12-05. What the user can try: on the setup screen (against an animal) turn on "Ugglan hjälper mig" and press Starta; the owl is there all game. Put the queen where a pawn takes it (1. e4 g6 2. Qh5) and the owl asks "Kan motståndaren ta damen på h5? Vill du prova igen?" with a "Försök igen" button that takes the move back; take a pawn and it cheers "Du tog en bonde!". Turn the switch off and nothing ever interrupts, but "Ångra" (top right corner, always there) still works.
  - **Where the setting lives.** Per profile in the existing `settings` store of IndexedDB (no schema change, version stays 1): one record `{ key: 'profile:<id>:owlHelps', value: boolean }` through `src/storage/settings-repo.ts` (`getOwlHelps`, `setOwlHelps`); `deleteProfile` removes a profile's settings too. With nobody chosen, or when the database cannot be opened, it is kept on the device in `localStorage` (`schackugglan.owlHelps`, in `device-prefs.ts`). `src/features/coach/owl-helps-setting.ts` (`owlHelpsSetting.load/save(profileId | null)`) picks between the two and never rejects. A new profile starts with it off (it does not inherit the device value). The setup screen reads it once the profiles are known (a press before the answer arrives wins), saves it when Starta is pressed (also when the game is for two, where the row is hidden and the game gets `owlHelps: false`), and passes `{ owlHelps }` to `newGame`. "Spela igen" keeps it as before.
  - **Takeback** (`takeBack()` in `game-store.ts`, pulled forward from T16): undoes the child's last move and the computer's answer to it, or only the child's move if the computer has not answered; one move in a game for two; unlimited; no-op when `canTakeBack` is false (no move yet, or only the computer's opening move; a finished game can be taken back too, see "Ångra after the game" below). It clears `thinking` and `engineFailed`; a late answer from the engine is thrown away by the existing "move list was replaced" check (tested, including playing the same move again). The store also has `gameNo`, which `newGame` and the e2e hook increase, so things that follow a game can tell a new game from a takeback. The "Ångra" button (`TakeBackButton.tsx`) sits in the top right corner, opposite the back arrow, so it takes no room from the board (board sizes are unchanged: 608 at 1280x800, 200 at 740x360, 352 at 390x844, 320/280 at 360x640 off/on). It is 48 px tall, `aria-disabled` and dimmed when there is nothing to take back (the focus stays), and gone when the game is over. Resign, draw offer, new game and autosave are still T15/T16.
  - **Speak-ups and cheers** (`coach.ts` pure `afterKidMove(memory, { before, played, side })`, `useCoach.ts` hook, `notice-text.ts` words; keys `coach.speakUp.*` and `coach.cheer.*`, banned-word test covers them). Only the child's own moves, only with the switch on and against the computer; never when the game is over after the move. Speak-up: (a) a missed mate in 1 (`mateInOne` on the position before the move, and the move was not one of them), else (b) a queen, rook, bishop or knight of the child that `hangingPieces` says can be won on the position after the move and that is worth more than whatever the move itself took (so Rxq with a rook that can be taken back is not nagged about); the most valuable piece is named with its square; pawns never. No Stockfish confirmation (the detector uses legal moves, so a check on the child's king or a pinned attacker is already right); not needed, so nothing can slow the computer's reply. **Throttle: at most once per 4 of the child's moves (`SPEAK_UP_EVERY`; quiet moves count, a takeback does not take one away; being silenced does not restart the count), and never twice for the same position the child stood in (FEN without move counters), however long ago; the memory is wiped by a new game.** One notice per move: a speak-up replaces the cheer that move would get (the ticket's "never on the same move as a speak-up"); a speak-up held back by the throttle leaves the cheer. Cheer facts in this order: promotion ("Du fick en dam!"), capture ("Du tog en löpare!", pawns too), check ("Schack!"), castling ("Du rockerade!"), always with the `glad` mood; a speak-up leaves the owl's mood as the game has it. The notice stays until the child's next move, a takeback or a new game (the computer's reply does not remove it, so "Försök igen" still works after the queen has been taken; it takes both moves back); a hint the child asks for covers it while the hint is up; it goes at once when the game ends. It is the one live region of the owl. `CoachCorner`'s `notice` got `onTryAgain` (the "Försök igen" button next to Tips, label `common.retry`).
  - **Setup screen.** `CoachToggle.tsx`: the whole row is a `role="switch"` (owl icon, "Ugglan hjälper mig", "Tips och ledtrådar från ugglan under partiet", no mention of praise), hidden when "En kompis" is chosen. The switch track on is green (new token `--color-switch-on`, 3:1 against the white card, tested), the knob also moves, so it is not colour alone. To keep the screen from scrolling more than before: 390x844 still fits (a little tighter card padding on phones), 740x360 fits now (it was 14 px too tall before): the visible heading is `sr-only` on short landscape screens and the Starta button and cards are a bit lower there. 360x640 scrolled before and still does (827 px).
  - **Known limits.** No Stockfish second opinion, so a "hanging" piece that is only lost after a long forced line is not caught, and one that the computer can take but that wins the child a larger trade later is still asked about (the value rule only looks at the move's own capture). Under-defended-by-count is not detected (T17). The speak-up names the opponent as "motståndaren", not the animal. The switch is decided at setup only; "Ångra" never changes it. If the database fails on save the choice goes to the device value, which the profile does not read back while its own database works. 740x360 and 360x640 were checked by screenshot only in Chromium emulation.
  - Tests: `coach.test.ts` (31, FEN fixtures), `useCoach.test.tsx`, `notice-text.test.ts`, `owl-helps-setting.test.ts`, `settings-repo.test.ts`, `game-store-takeback.test.ts`, `GameScreen.coach.test.tsx`, SetupScreen tests, token test; `e2e/coach.spec.ts` (setup switch and its memory, a hanging queen and Försök igen with the real engine, a cheer, switch off, Ångra with the switch off and in a game for two, axe). Screenshots: `/tmp/schackugglan-coaching/screens/t20-*.png`.
  - Review fixes, 2026-12-05: (1) `playWithFriend` now sets `owlHelps` false, so a game for two has no owl or Tips and "Spela igen" no longer carries help into a rematch; the live speak-up goes with it (`useCoach` drops its notice when help is off or the opponent is gone) and so does a hint's highlight on the board. (2) `SetupScreen`: Starta waits for the stored answer if it is pressed before it arrives, the answers (`pressedOwlHelps`, `storedOwlHelps`) are tied to the profile they were given for so a profile change never reuses one, and the choice is saved with the game's value. (3) A cheer is shown but not read out (`notice.announce: false`, `OwlBubble` `quiet`, test id `owl-quiet`) because the child's player bar already announces the same move; speak-ups and hints stay in the owl's one live region. (4) `GLOSSARY.md`: new entry "Help switch" (`owlHelps`, `CoachToggle`), Coach and Owl entries say the owl is shown only when the switch is on; SPEC says "help switch" too. (5) `coach.tips.close` removed from both json files, `common.close` is used. (6) One `PIECE_VALUE` table in `src/chess/detectors/values.ts`, used by `hanging.ts` and `coach.ts`. (7) `toSquares` and `colorOf` are exported from the detectors index and used by `hints.ts`. (8) `TakeBackButton` builds its class with `cx`.
  - Ångra after the game, 2026-12-05: `takeBack()` now also works on a finished game (SPEC: takebacks are always free), against the computer undoing the child's last move and the reply to it, or the move that ended the game, in a game for two one move; the result view goes by itself because it is derived from the position. `ResultPanel` has an "Ångra" (`TakeBackButton`, secondary, 48px) next to "Byt motståndare", on every result with the switch on or off; the corner button stays hidden while the result is up. Coach memory is unchanged by it (`useCoach` tests): no stale notice, the same position is not asked about twice, the throttle keeps counting. Screens: `/tmp/schackugglan-coaching/screens/angra-result-*.png`.
  - (Original ticket text follows.)
  - Decided 2026-12-05: the toggle is the "Ugglan hjälper mig" row on the setup screen (`docs/design/reference/setup-desktop.png`, copy "Tips, beröm och ångra under partiet"; change the copy to "Tips och ledtrådar från ugglan under partiet" or similar, because there is no praise here and undo is not behind the switch). The switch is chosen at setup only and cannot be changed during a game. The "Ångra" button is always on the play screen, switch on or off, against the computer and with a friend (SPEC: takebacks are always free). Takeback logic is pulled forward from T16 (store `takeBack()`: undo the last move pair, or the last move if the engine has not replied, unlimited, never against a finished game); resign, draw offer and new game stay in T16, autosave in T15.
  - Setting (per profile, default off). When on, after the kid's move run a short check: piece about to be lost, or a missed mate in 1. If found, owl asks a gentle question and offers "Försök igen" (takeback). Throttled: at most once per few moves, never twice for the same position. Also (folded in from the old optional T20b): after the kid's own move the owl may cheer a fact, never a verdict: "Du tog en löpare!", "Schack!", "Du rockerade!", "Du fick en dam!", with the `glad` mood. Only the kid's moves, only facts (capture, check, castling, promotion), at most one per move and never on the same move as a speak-up. No template says anything about a move being good, bad, best or a mistake.
  - Acceptance: with Coach off, nothing ever interrupts. With Coach on, it fires on fixtures for hanging queen and missed mate in 1 and not on ordinary moves. "Försök igen" restores the position before the move.
  - Verify: unit tests with fixtures and Playwright.
  - Depends on: T19 (T16's takeback logic is built here)
  - Files: `src/features/coach/coach.ts`, `CoachToggle.tsx`, `src/storage` (setting), tests

### Checkpoint F
- [ ] Hints reviewed in Swedish by the user and tried by the kids. **Human review.**

---

## Slice 1g: Offline and polish

- [ ] **T21: PWA and offline** (M)
  - `vite-plugin-pwa` with precache of everything including WASM. Update prompt that does not interrupt a game. The manifest and icons already exist from D2 (`public/manifest.webmanifest`): reuse them, do not generate a second manifest.
  - Acceptance: after one visit, the app works with the network off, including playing vs the engine. Works from the sub-path. Installable on Android Chrome.
  - Verify: Playwright offline test against `preview` with the real base path (spec criterion). Manual on devices.
  - Depends on: T13 (and T4)
  - Files: `vite.config.ts`, `src/app/pwa.ts`, `e2e/offline.spec.ts`

- [ ] **T10: Parent gate and Parent area skeleton** (S) — **dropped 2026-12-10: no parent gate, replaced by T41 (settings screen) in Slice 4.** Deferred 2026-12-05 from Slice 1c. Nothing before T22 needs it: there is no progress to reset until Slice 2, and the language switch is not urgent. Its first real content is the T22 install guide.
  - "Hold for 3 seconds" gate (built in T9b, reuse it here). Parent area with language switch and "reset progress" (with confirm dialog). Other items are placeholders for later tasks.
  - Acceptance: a quick tap does not open the gate. A 3 s hold does. Reset clears only the chosen profile after confirmation. Gate is keyboard-operable.
  - Verify: unit test for the hold logic with fake timers, Playwright test.
  - Depends on: T9
  - Files: `src/features/parent/*`, `src/features/profiles/ParentGate.tsx`, tests

- [ ] **T22: Sounds and install guides** (S)
  - **Updated 2026-12-10:** there is no Parent area or parent gate (see T10, T41). The install guide and the Android install button go on the settings screen, `#/settings`.
  - CC0 move, capture and check sounds with a mute toggle (per profile). Parent area: Android "Installera" button (`beforeinstallprompt`) and an iPad "Lägg till på hemskärmen" guide with the eviction warning.
  - Acceptance: sounds default on and mute persists. Install guide is shown on iPad user agents. Sound sources and licenses listed in `docs/credits.md`.
  - Verify: unit tests for the settings, manual on devices.
  - Depends on: T10, T21
  - Files: `src/assets/sounds/*`, `src/features/play/sounds.ts`, `src/features/parent/InstallGuide.tsx`, `docs/credits.md`

- [ ] **T23: Accessibility and responsive pass** (M)
  - Axe checks on every screen via Playwright, viewport matrix (360, 768, 1024, 1440; landscape and portrait tablet), `prefers-reduced-motion`, contrast audit of tokens, keyboard reachability of every control (the board is pointer-only, ADR 0003), empty/loading/error state review.
  - Acceptance: zero axe violations, contrast 4.5:1 or better, no horizontal scroll, tap targets 48px or larger.
  - Verify: `npm run e2e`.
  - Depends on: T22
  - Files: `e2e/a11y.spec.ts`, `src/styles/tokens.css`, small fixes across components

### Checkpoint G: Slice 1 complete
- [ ] All Slice 1 success criteria in `SPEC.md` met (including measurable level criteria and sub-path offline test).
- [ ] **User real-device checklist:** install to home screen (Android and iPad), play offline, resume after closing, no horizontal scroll, sounds work. Then a playtest with both kids on their own tablets. Notes recorded in `docs/playtests/`.
- [ ] **Human review before Slice 2.**

---

## Slice 2: Lessons (Stages 0–2)

- [x] **T24: Exercise schema and `validate:lessons`** (M, TDD)
  - Done: T25 imports `Exercise`, `Lesson`, `Stage`, `Goal`, `GOALS` from `src/content/types.ts`, the path `stages` from `src/content/stages.ts` (empty until T28), and `fixtureLesson` (one exercise per goal) from `src/content/fixtures.ts`. `validateStages(stages, {sv, en})` is in `scripts/validate-lessons.ts`. `acceptedMoves` are UCI strings, and `captureFree` and `mateIn1` also require every free capture or mating move to be accepted.
  - Types for `Exercise` (fen, goal, acceptedMoves, promptKey, optional highlights), `Lesson`, `Stage`. Goal types for Stages 0–2: `findMove`, `captureFree`, `escapeAttack`, `mateIn1`, `stalemateOrMate`. The script checks legal FEN, accepted moves legal, the goal truly achieved, i18n keys exist, unique ids.
  - Acceptance: the validator rejects each kind of bad fixture and accepts good ones. `npm run validate:lessons` runs in CI.
  - Verify: `npm test -- scripts` and `npm run validate:lessons`.
  - Depends on: T17, T2
  - Files: `src/content/types.ts`, `scripts/validate-lessons.ts`, tests, CI workflow

- [x] **T25: Lesson runner** (M)
  - Done: T26 imports `LessonRunner` (props `lesson`, `onComplete(completion: {lessonId, correct, total, passed})` called once, and only, when about 80% were solved at the first try, and `leaveTo`) and `findLesson(id)` from `src/features/lessons/`, and the route is `#/lessons/:id` (`LessonScreen`). T27 wires moods in `LessonRunner.tsx` (one constant, `LESSON_MOOD`, is neutral for now) on the pure `LessonState` phases in `lesson-state.ts` (`asking`, `retry`, `solved`, `finished`). The fixture lesson is only reachable in the dev server and the e2e build, not in the deployed site.
  - Runs a lesson's exercises on the board: prompt, accepted-move check, unlimited retries with "försök igen" (no red, no "failed" state), optional hint (reuses T18), completion at about 80% correct, simple short sentences.
  - Acceptance: with a three-exercise fixture lesson, correct/incorrect/retry flows work, completion rule is unit tested, and a wrong move is never labelled "wrong".
  - Verify: unit tests plus Playwright.
  - Depends on: T24, T19
  - Files: `src/features/lessons/LessonRunner.tsx`, `lesson-state.ts`, `e2e/lesson.spec.ts`

- [x] **T26: Progress path, stars and unlock rules** (M)
  - Done (parent unlock override left out: it needs the parent gate T10): T28 registers content by filling `stages` in `src/content/stages.ts` (each `Stage` has `titleKey` and `lessons`); the path, the hub card and the routes follow by themselves, and the fixture stage then disappears from dev and e2e, so point `e2e/progress.spec.ts` at a real lesson. The placement check writes `saveLessonProgress(db, profileId, lessonId, 0)` for every lesson of the stages it skips (0 stars = done without stars: unlocks the next stage, shows "Klar"), or `useProgress.getState().complete(profileId, lessonId, 0)` from a screen. Stars rule is in `unlock.ts`: 3 for no slip, 2 for one, 1 for completing with more.
  - **Changed 2026-12-10: nothing is locked any more.** Every stage and lesson is open from the start, "Din tur" points at the first lesson not done, and the parent unlock override is dropped. (The original wording follows.)
  - Path screen with stages and lessons, stars on completion, stages unlock in order, replay always allowed, per-profile progress persisted (storage migration v2).
  - Acceptance: unlock logic unit tested. Migration v1→v2 test passes with existing profiles intact. No comparison between profiles anywhere.
  - Verify: unit tests, Playwright (finish a lesson, see star, reload).
  - Depends on: T25, T8
  - Files: `src/features/lessons/ProgressPath.tsx`, `unlock.ts`, `src/storage/progress-repo.ts`, `migrations.ts`, tests

- [x] **T27: Owl feedback in lessons** (XS) — done 2026-12-10. `moodForLesson` (`lesson-mood.ts`, pure, unit tested) replaces `LESSON_MOOD`: glad when solved, hurra on a passed lesson (glad on "Nästan där"), tänker while a hint is shown, neutral otherwise, never oj. No new strings needed.
  - The owl component, its five moods and reduced-motion handling come from D6 (see ADR 0003). This task only wires moods into the lesson runner: `glad` on a correct step, `hurra` on a finished lesson, `tanker` while a hint is shown. Positive and neutral feedback strings only.
  - Acceptance: all text via i18n, owl is decorative (`aria-hidden`) with text carried by the bubble, a wrong move never gets `oj`.
  - Verify: unit test of the mapping, visual check, axe.
  - Depends on: T25, D6
  - Files: `src/features/lessons/*`, `src/features/play/owl-mood.ts`, `sv.json`

- [ ] **T28: Content: Stage 0 warm-up lessons** (M)
  - 2–3 warm-up lessons (board, moves, capture). User reviews Swedish text. **Updated 2026-12-10: the placement check is dropped, because nothing is locked.** Not built yet: the path starts at Stage 1, and the Stage 0 sticker (`stage-stage0`, "Uppvärmning") cannot be earned until these lessons exist. Stage 1 lesson 1 assumes a child already knows how the pieces move.
  - Acceptance: `validate:lessons` passes. A 6-year-old can follow the first lesson (playtest).
  - Verify: validator, playtest.
  - Depends on: T26
  - Files: `src/content/stage0/*`, `sv.json`, `en.json`

- [ ] **T29: Content: Stage 1, safe and unsafe pieces** (two batches of 4–5 lessons) (M each)
  - Content written 2026-12-10 (both batches in one go): `stage1` with eight lessons (42 exercises) in `src/content/stage1/` (`take.ts` lessons 1-3, `safe.ts` 4-6, `pieces.ts` 7-8), registered in `stages.ts`, texts under `lessons.stage1.*` in `sv.json` and `en.json`. `validate:lessons`, unit tests and e2e pass, and all eight lessons were played through at 360x640. **The user reviewed the Swedish text (2026-12-10, "looks good"). Still open: one kid completing the batch.** Lessons: 1 Ta en pjäs, 2 Ta en gratis pjäs, 3 Skyddade pjäser, 4 Rädda pjäsen, 5 Skydda pjäsen, 6 Ta eller flytta?, 7 Alla pjäser, 8 Allt tillsammans. Every answer set was checked with a script that lists all legal moves (free captures, or all moves after which nothing can be taken), 5 of 42 positions are Black to move (the board turns round). `e2e/progress.spec.ts` now plays lesson `stage1-01`, `e2e/hub.spec.ts` expects the Lektioner card everywhere; the fixture stage no longer shows (the fixture lesson is still reachable by id for `e2e/lesson.spec.ts`).
  - Attack, defend, take the undefended piece. About 5 exercises per lesson, short sentences.
  - Acceptance per batch: validator passes, user reviewed Swedish text, one kid completed the batch.
  - Depends on: T28
  - Files: `src/content/stage1/*`, i18n files

- [ ] **T30: Content: Stage 2, check, mate, stalemate** (two batches of 4–5 lessons) (M each)
  - Status 2026-12-10: content written and validated, not done. `src/content/stage2/*` has 9 lessons (45 exercises, `stage2-01` to `stage2-09`; texts under `lessons.stage2` in `sv.json`/`en.json`), registered in `stages.ts`, with shape and accepted-set tests in `stage2.test.ts`. New goal `giveCheck` (every accepted move gives check, every checking move accepted) is in `types.ts` and `validate-lessons.ts`. The user reviewed the Swedish text (2026-12-10, "looks good"). Still needed: one kid completing each batch. A king in check now gets its own first and second hint (`coach.hint.tier1.inCheck`, `tier2.inCheck`). The code review of Slice 2 found one real issue (closing the answer hint kept first-try credit) and five small ones; all fixed.
  - Check, escape check, mate in 1, back-rank mate, stalemate.
  - Acceptance per batch: as T29.
  - Depends on: T29 (schema work may overlap)
  - Files: `src/content/stage2/*`, i18n files

### Checkpoint H: first version for the kids
- [ ] Slices 1–2 done. All spec success criteria that apply are met. `validate:lessons` green in CI.
- [ ] **Human review. Break down Slices 3 and 4 in detail based on what the kids actually did.**

---

## Slice 3: Stages 3–4, stickers (broken down 2026-12-10)

Decisions (the user, 2026-12-10): nothing is locked (see Slice 2). **Stickers:** one per finished stage (every lesson of the stage done, any stars) plus a few cheerful specials. Nothing is ever lost, no comparison between profiles, no "you are missing a sticker" language. Branch `slice-3`, one PR, stacked on `open-lessons`. Swedish text is reviewed by the user per batch, as in Slice 2. Every accepted-move set is checked by the validator and, as in Slice 2, by a script that lists all legal moves.

- [x] **T31: Goals for Stage 3** (M, TDD) — done 2026-12-10. Stage 3 goals `captureBest`, `fork`, `pinOrSkewer`: detectors in `src/chess/detectors/`, checks in `scripts/goals-stage3.ts`.
  - Done 2026-12-10. Detectors in `src/chess/detectors/` (`best-capture.ts`, `fork.ts`, `pin-skewer.ts`, each with a test), validator side in `scripts/goals-stage3.ts` (tests in `scripts/validate-stage3-goals.test.ts`), fixture lesson `fixtureMaterialLesson`. Decisions: `captureBest` counts the exchange on the capture's own square (the opponent may stop recapturing), accepts all ties, and needs the best capture to win more than 0 (an equal trade has no answer). `fork` needs two or more targets that are worth more than the forker or have no legal recapture (the king counts), the forker must not be takeable for free, and every such move must be accepted. `pinOrSkewer` is a bishop, rook or queen lined up with two enemy pieces of different value (pin: the one behind is worth more; skewer: the one in front is), safe from a free capture, every such move accepted. Piece values are taught in the prompt text only, no answer UI.
  - New goals in `src/content/types.ts` and `scripts/validate-lessons.ts`, each with validator tests (accepts good fixtures, rejects each kind of bad one): `captureBest` (the capture that wins the most material by piece value 1/3/3/5/9, ties all accepted, for "which capture wins more" and "good trade"), `fork` (every accepted move attacks two or more enemy pieces that are each worth more than the forker or undefended, and the forker cannot simply be taken for free), `pinOrSkewer` (the accepted move lines up two enemy pieces on a line with the king or a more valuable piece behind). Also decide how piece values are taught: a prompt only, no new answer UI.
  - Acceptance: `validate:lessons` rejects a fork that loses the forking piece, a capture that is not the best, and a missing accepted move. Fixture lesson covers every new goal.
  - Verify: `npm test -- scripts`, `npm run validate:lessons`.
  - Depends on: T24
  - Files: `src/content/types.ts`, `src/content/fixtures.ts`, `scripts/validate-lessons.ts`, tests

- [x] **T32: Goals for Stage 4** (M, TDD) — done 2026-12-10. Stage 4 goals `parryThreat`, `defendMate`, `mateIn2` (also accepts a mate in 1): `scripts/goals-stage4.ts`, detectors `threats.ts`, `mate-in-two.ts`.
  - New goals: `parryThreat` (the opponent threatens something real in the start position: a free capture or mate in 1; after every accepted move the threat is gone and no new one is created; every such move is accepted), `mateIn2` (first move only: every accepted first move forces mate in 2 against every reply, found by a small search in the validator; the runner accepts the first move and does not ask for the second), `defendMate` (the opponent threatens mate in 1, accepted = the moves that stop it). Reuse `escapeAttack` where it already fits.
  - Acceptance: as T31, and the search is fast enough that `validate:lessons` stays under a few seconds in CI.
  - Verify: `npm test -- scripts`, `npm run validate:lessons`.
  - Depends on: T24
  - Files: as T31 (the goals file is shared with T31: merge carefully)

- [x] **T33: Content: Stage 3, winning material** (two batches of 4–5 lessons) (M each) — done 2026-12-10. Stage 3: 9 lessons, 46 exercises, `stage3` (texts reviewed: open). Also fixed `Board.tsx` ignoring taps after the board moved (chessground bounds cache). One kid completing each batch is still open.
  - Piece values, good and bad trades, fork (knight first, then queen and pawn), pin, skewer. About 5 exercises per lesson, short sentences, a mix of White and Black to move. Registered in `stages.ts` and `stage-ids.ts`; texts under `lessons.stage3.*` in `sv.json` and `en.json`; one file per topic in `src/content/stage3/`, with a shape and accepted-set test like `stage2.test.ts`.
  - Acceptance per batch: validator passes, answer sets checked against all legal moves, user reviewed the Swedish text, one kid completed the batch.
  - Depends on: T31
  - Files: `src/content/stage3/*`, `stages.ts`, `stage-ids.ts`, i18n files

- [x] **T34: Content: Stage 4, defend and look ahead** (two batches of 3–4 lessons) (M each) — done 2026-12-10. Stage 4: 8 lessons, 40 exercises, `stage4`. Text review and one kid per batch still open.
  - "What does my opponent threaten?", defend against mate in 1, parry a threat, mate in 2 (first move). Same files and acceptance as T33 under `stage4`.
  - Depends on: T32 (and T33 for the shared registration; the lessons themselves are independent)
  - Files: `src/content/stage4/*`, `stages.ts`, `stage-ids.ts`, i18n files

- [x] **T35: Sticker storage and earning rules** (M, TDD) — **ask-first item: IndexedDB schema change, approved by choosing this slice** — done 2026-12-10. migration v3 `stickers`, rules in `src/features/stickers/earned.ts`.
  - Migration v3: store `stickers`, one record per profile and sticker, keyed `[profileId, stickerId]`, with a `profileId` index, `earnedAt`. Repo functions like `progress-repo.ts`, a Zustand store like `progress-store.ts`. A pure `earned(stages, done, ...)` that returns the sticker ids a profile has the right to: stage sticker `stage-<id>` when every lesson of that stage is done; specials `first-lesson`, `first-three-stars`, `first-game` (a game against the computer was finished, whatever the result), `all-stars-stage` (three stars on every lesson of one stage). Awarding is idempotent and never takes one back. Deleting a profile removes its stickers.
  - Acceptance: migration v2→v3 test keeps profiles, games and progress intact. Rules unit tested, including a stage with no lessons yet and a lesson id that is no longer on the path.
  - Verify: unit tests.
  - Depends on: T26
  - Files: `src/storage/schema.ts`, `migrations.ts`, `stickers-repo.ts`, `src/features/stickers/earned.ts`, `stickers-store.ts`, tests

- [x] **T36: Sticker artwork** (M) — done 2026-12-10. 11 stickers in `src/assets/stickers/` (the user reviews the art and the names).
  - One flat sticker per stage (all seven, so Slice 4 needs no art) plus the four specials, drawn as SVG in the owl style of `docs/decisions/0003-brand-identity.md` (palette, one radius scale, no gradients), under `src/assets/stickers/`. Each with a Swedish and English name (`stickers.<id>.name`). The user reviews the art.
  - Acceptance: 11 SVGs, legible at 96 px and at 360 px width, contrast of any text at least 4.5:1, decorative `aria-hidden` with the name as text.
  - Verify: a rendered sheet checked in Chrome DevTools emulation.
  - Depends on: none (parallel with everything)
  - Files: `src/assets/stickers/*`, i18n files

- [x] **T37: Sticker book and earning moment** (M) — done 2026-12-10. sticker book `#/stickers`, hub card, earning moment on the lesson end screen.
  - A sticker book screen `#/stickers` for the playing profile: earned stickers in colour, the rest as plain outlines with no "locked" or "missing" wording (the title of an unearned sticker is shown as a question mark). A card on the hub next to Lektioner. When a lesson is finished and earns a sticker, the lesson end screen shows it with the owl `hurra`; reduced motion respected. A finished game awards `first-game`.
  - Acceptance: no comparison between profiles, all text via i18n, loading, error and empty states, axe clean, tap targets 48px, fits 360px.
  - Verify: component tests, Playwright (finish a lesson, get the sticker, reload, still there, other profile has none), axe.
  - Depends on: T35, T36
  - Files: `src/features/stickers/*`, `src/features/lessons/LessonRunner.tsx`, `src/app/HomePage.tsx`, router, `e2e/stickers.spec.ts`

- [x] **T43: Opponent stickers** (M, TDD) — added 2026-12-10 at a kid's request — done 2026-12-10. five opponent stickers `beat-level-1..5`, awarded by `useAwardGameStickers` (a win against the computer only).
  - Five more stickers, one per opponent level, awarded when the kid **wins** a game against that level (ids `beat-level-1` to `beat-level-5`, animals Mus, Kanin, Räv, Björn, Lejon as in `play.level.*`). Rules decided with the user: only a win counts (not a draw, not a game for two); the colour played, "Ugglan hjälper mig" and takebacks do not matter; beating a higher level does not give the lower ones; the sticker is never taken away. Unearned ones are the same "?" outline as the others, never "locked"/"missing" words, and the owl and text are cheerful ("Du slog Lejonet!"), a not-yet-earned Lejon must read as "not yet", never as a failure.
  - Needs: the ids and rules (`sticker-ids.ts`, `earned.ts`: a new fact `levelsBeaten`), five animal SVGs (same flat style as T36, a contact sheet outside the repo to look at), names `stickers.<id>.name` in sv and en, the award on game end (extend `useAwardFirstGame`, which already awards `first-game` from `GameScreen`; it must know the level and the result) and a celebration when a game ends with a new sticker (a short line under the result, no layout change that hides the result), the sticker book showing 16 stickers, counts "n av 16". No schema change (the sticker store already keys on any id).
  - Acceptance: unit tests for the rule and the award (win vs draw vs loss vs two players vs each level), the book at 360px with 16 stickers, axe clean, a Playwright test that beats the level 1 opponent (see how `e2e/engine-play.spec.ts` or `result.spec.ts` get a won game quickly, for example a fake engine or a set position) and finds the sticker in the book.
  - Depends on: T35, T36, T37
  - Files: `src/features/stickers/*`, `src/assets/stickers/*`, `src/features/play/GameScreen.tsx` (one hook line), i18n files, `e2e/stickers.spec.ts`

### Checkpoint I: Slice 3 done
- [ ] Validator green, all unit and e2e tests green, code review done. **Human review:** the Swedish text of Stages 3 and 4, the sticker art, and one kid completing each content batch.

---

## Slice 4: Stages 5–6 and the backup (broken down 2026-12-10)

Decisions (the user, 2026-12-10): **no parent gate** (T10 is replaced by T41, a plain settings screen). Destructive actions (reset progress, restoring a backup) reuse the 3 second hold and confirm dialog that profile delete already has (`HoldButton`), so a stray tap cannot wipe a kid's stars. "Unlock any stage" is dropped: nothing is locked. **Guided whole games are not in this slice** (see Later). Branch `slice-4`, one PR, stacked on `slice-3` because the backup must include the sticker store.

- [x] **T38: Goals for Stages 5–6** (S, TDD) — done 2026-12-10 (goals `promote` and `stopPawn`)
  - `promote` (every accepted move promotes or is the move that wins the pawn race; a hand-checked set), `stopPawn` (the accepted moves stop a passed pawn from promoting, checked by a short search). Opening-principle exercises (centre, develop, castle) use `findMove` with a hand-picked set; no new goal.
  - Acceptance: validator tests for each, fixtures.
  - Verify: `npm test -- scripts`, `npm run validate:lessons`.
  - Depends on: T31, T32 (shared goals file)
  - Files: `src/content/types.ts`, `fixtures.ts`, `scripts/validate-lessons.ts`, tests

- [x] **T39: Content: Stage 5, pawns and endings** (two batches of 3–4 lessons) (M each) — written 2026-12-10 (text review and one kid per batch still open). `stage5` has eight lessons (40 exercises, `stage5-01` to `stage5-08`) in `src/content/stage5/`: 1 Så går bonden, 2 Bonden tar snett, 3 Fribonden, 4 Skjut fram fribonden, 5 Bonden blir dam (`promote`), 6 Stoppa bonden (`stopPawn`, bishop and knight), 7 Kapplöpning (`promote` race), 8 Kungen och bonden (`stopPawn` with kings, then two `promote` races where the king helps). Every answer set is re-checked by `stage5.test.ts` and the validator; 15 of 40 are Black to move. Key squares and the opposition are left out: a race has to be decided within four moves, so no goal can check them exactly. `e2e/stage5.spec.ts` plays lessons 1, 5 and 7 at 360x640.
  - Passed pawns, promotion, pawn race (the answer is the move that wins it), king and pawn against king (key squares only as a gentle extra). Same acceptance and files as T33 under `stage5`.
  - Depends on: T38
  - Files: `src/content/stage5/*`, `stages.ts`, `stage-ids.ts`, i18n files

- [x] **T40: Content: Stage 6, opening principles** (3–4 lessons) (M)
  - Centre, develop knights and bishops, castle, do not bring the queen out early. Short, `findMove` exercises with hand-picked sets (all sensible developing moves accepted). Same acceptance and files as T33 under `stage6`.
  - Done: four lessons of five `findMove` exercises (`stage6-01` centre, `-02` develop, `-03` castle, `-04` new pieces and the queen waits), 9 of 20 with Black to move. `src/content/stage6/rules.ts` holds the small rule per lesson (centre pawn move, knight or bishop off the back rank and a knight never to the edge, castling or the move that makes it possible) plus "leaves nothing to be taken for free and no mate in 1"; `stage6.test.ts` checks every accepted set equals exactly the legal moves that follow the rule, from calm positions (no hanging piece, no free capture, no check). Registered in `stages.ts` and `stage-ids.ts`; `e2e/stage6.spec.ts` plays all four lessons at 360px with touch.
  - Depends on: T38
  - Files: `src/content/stage6/*`, `stages.ts`, `stage-ids.ts`, i18n files

- [x] **T41: Settings screen** (S) — replaces T10 (no gate) — done 2026-12-10 (settings screen at `#/settings`)
  - `#/settings`, linked from the hub. Language (reuse `LanguageMenu`), "Börja om med stjärnorna" for the playing profile (3 second hold, then a confirm dialog; clears that profile's progress and stickers and nothing else), and the home of the backup (T42). The T22 install guides belong here when T22 is done.
  - Acceptance: a quick tap on the reset does nothing, a hold plus confirm clears only the chosen profile. Keyboard operable, axe clean, 360px. Add `deleteProgressFor(profileId)` to the repos.
  - Verify: component tests, Playwright.
  - Depends on: T35
  - Files: `src/features/settings/*`, `src/storage/*-repo.ts`, router, `e2e/settings.spec.ts`

- [x] **T42: Backup export and import** (M, TDD) — done 2026-12-10 (`backup-parse.ts`, hostile file refused, restore in one transaction)
  - Unknown lesson and sticker ids in a file are dropped and counted (decided in the build; a file from a newer app with the same DB version loses them).
  - Export one JSON file (`schackugglan-backup-<date>.json`) with the profiles, progress, stickers, per-profile settings and finished games (not an unfinished game), a `format` number and the app's DB version. Download through a Blob link (works on iPad Safari), import through `<input type="file">`. Import validates the file (shape, known version, nothing unknown trusted, size limit), shows what is in it ("2 spelare, 31 lektioner"), asks for the 3 second hold, and replaces everything in one transaction (all or nothing). A file from a newer app version is refused with a friendly message. Nothing leaves the device.
  - Acceptance: round trip gives the same data. A broken, empty, wrong-version or hostile file (huge, wrong types, `__proto__` keys) changes nothing. Profile ids stay consistent with progress and sticker records.
  - Verify: unit tests with `fake-indexeddb`, Playwright (export, reset, import, stars are back).
  - Depends on: T41, T35
  - Files: `src/features/settings/backup.ts`, `BackupSection.tsx`, tests, `e2e/backup.spec.ts`

### Checkpoint J: Slice 4 done
- [ ] Validator green, all tests green, code review done. **Human review:** Swedish text of Stages 5 and 6, the backup file on a real tablet (download and import through Safari and Chrome), one kid completing the new batches.

---

## Next (agreed 2026-12-10)

1. The kids play what exists (Stages 1 to 6, stickers, settings), and we note what they trip over. This decides the order below.
2. T15 and T16: autosave and resume, then resign, draw offer and the new-game flow.
3. T21 and T22: offline use (PWA), then sounds and the install guide on the settings screen.
4. T23: the accessibility and responsive pass (a screen-reader user cannot get past the 3 second hold).
5. T28: the Stage 0 warm-up lessons, earlier if the 6-year-old struggles with lesson 1 of Stage 1.
6. Human checks still open: the Swedish text of Stages 3 to 6 and the backup screens, the sticker art and names, one kid per lesson batch, and the real-device checks (iPad and Android).

## Later (not yet broken down)

- **Guided whole games** (end of Stage 6): a new lesson type that starts a game from a position with the owl beside the board. Plan it after the kids have used Stages 3–6.
