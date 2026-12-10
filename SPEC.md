# Spec: Schackugglan (chess coach for kids)

Status: APPROVED by the user (2026-12-01) with four edits applied (thin Slice 1, measurable level-1 criterion, hint-detection logic, sub-path hosting check). Decisions confirmed: license GPL-3.0, lightweight GitHub Actions CI, hosting on GitHub Pages (project site, base path `/schackugglan/`), engine draw-offer rule as in `tasks/plan.md`. Claude has no tablet hardware: it verifies with Chrome DevTools device emulation and Playwright, and real-device checks are done by the user at checkpoints. Derived from the requirements interview (Q1–Q32) and `docs/research/curriculum.md`.

## Objective

A Swedish-language chess coach web app for two children (ages 6 and 9) who know the basic rules and play casually. It is a free, open-source family project, shareable by link. No backend, no accounts, no tracking.

**Success looks like:** both kids open it on their own tablet (Android or iPad), pick their profile, and (1) play a friendly game against an opponent at a level where they can win, with optional hints that make them think, and (2) work through short Swedish lessons that teach chess basics in a sensible order. They feel encouraged, never corrected or compared.

### Principles
- **Learning over correcting.** Nothing is flagged "wrong" automatically. No blunder labels, red marks, scores against the kid, ratings, leaderboards or timers.
- **Optional help.** One switch, "Ugglan hjälper mig" (off by default, on the setup screen, remembered per profile). When it is on, the owl and its speech bubble are on screen for the whole game (like a coach beside the board), the kid can pull hints, and the owl speaks up, gently and only for big things. Between those moments the bubble holds a calm line about the game, so the owl showing up never means "you did something wrong". When it is off there is no owl, no bubble and no Tips button. The switch is set before the game and cannot be changed during it: turning help on halfway is too easy a way to stop trying. Takebacks ("Ångra") are always free and do not depend on the switch.
- **Both kids can read.** No text-to-speech in v1. Short sentences, informal "du" tone.
- **Same path for both kids.** One lesson path and one exercise set. No age setting.

### Features

**Profiles**
- "Vem spelar?" screen with two avatar tiles (name plus animal). No passwords.
- Each profile keeps its own progress, stickers, opponent level and unfinished game.
- A plain settings screen, no parent gate (decided 2026-12-10): language switch (sv default, en), reset progress and restoring a backup (each needs a 3 second hold and a confirm so a stray tap cannot wipe stars), backup export/import (file), iPad "Lägg till på hemskärmen" guide, Android install button.

**Play**
- Opponent: Stockfish (WASM, single-threaded lite build) in a Web Worker, 5 animal-named levels. The lowest level is weak and human-like (Skill Level, depth cap and a random-mistake chance) so a beginner wins most games.
- Kid picks White or Black. The board flips for Black. No clocks.
- Tap-to-move and drag. Legal destinations show as dots.
- The current game autosaves and resumes. A short per-kid list of finished games is kept. Resign, offer a draw and start a new game are all available. Takebacks are always free.
- Move sounds on by default, with a mute toggle.

**Hints (Coach)**
- "Tips" button, pulled by the kid and shown only when "Ugglan hjälper mig" is on, three tiers:
  1. A guiding question ("Är någon av dina pjäser i fara?", "Kan du ge schack?").
  2. A highlight of the relevant piece or area.
  3. The actual move, shown only if the kid asks again.
- "Ugglan hjälper mig" switch (the help switch, see GLOSSARY; off by default). When on, the owl speaks up only for big things (a piece about to be lost, a missed mate in 1), as a gentle question, and offers "Försök igen" (takeback). The owl never judges a move: no "fel", no "bra drag", no grades. It may cheer facts about the kid's own move ("Du tog en löpare!", "Schack!", "Du rockerade!"). Decided 2026-12-05 with the user, following `docs/design/reference/setup-desktop.png` over the earlier "Tips always, Coach separate" wording. The switch is chosen at setup only, never toggled mid-game. "Ångra" is always available, as in "Takebacks are always free" above.
- **How hints are produced.** Tiers 1 and 2 come from deterministic detectors in `src/chess/` (own piece attacked and undefended or under-defended, opponent piece capturable for free, mate in 1 available, check available). The detector that fires picks the Swedish question template (tier 1) and the highlight (tier 2). If no detector fires, a generic question is used. Tier 3 and the Coach "big thing" trigger use Stockfish (short fixed-depth search): a hint move must be legal and must not lose material according to the engine. Detectors are unit-tested against FEN fixtures.
- Messages come from Swedish templates. No LLM in v1.

**Lessons**
- One ordered path of 7 stages, about 45–55 lessons of 5–10 minutes with about 5 exercises each. All lessons are hand-authored in Swedish. Exercises are data: a FEN plus accepted moves.

| Stage | Topic | Lessons (est.) |
|---|---|---|
| 0 | Warm-up and placement | 2–3 |
| 1 | Safe and unsafe pieces: attack, defend, take the undefended piece | 8–10 |
| 2 | Check, mate in 1, back-rank mate, stalemate | 8–10 |
| 3 | Winning material: piece values, trades, forks, pins, skewers | 8–10 |
| 4 | Defend and look ahead: "what is the opponent threatening?", mate in 2 | 6–8 |
| 5 | Pawns and endings: passed pawns, promotion, pawn races | 6–8 |
| 6 | Opening principles, then guided whole games | 5–6 |

- **Nothing is locked** (decided 2026-12-10, replacing "stages unlock in order"): the kids can explore any stage and lesson in any order, and completed lessons are always replayable. The path only suggests a next lesson ("Din tur"). Stage 0 keeps a placement check that marks earlier lessons as done without stars. There is no parent unlock.
- A lesson counts as finished at about 80% correct, with unlimited retries and no "failed" state (only "försök igen").
- Early exercises use few pieces and very short sentences so they work for the 6-year-old.
- Checkmate comes early (Stage 2), following Chess.com, Lichess and CSC, not the Stappenmethode.

**Motivation**
- An owl mascot. Stars for finishing lessons and a progress path. Collectible stickers. Nothing competitive, no comparison between kids and no streak-loss guilt.

### Out of scope for v1
Review of the kids' own games, an LLM or free-chat tutor, Lichess puzzle practice, text-to-speech, dark mode, real-iPad automated tests, accounts, a backend, analytics.

## Tech Stack

| Concern | Choice |
|---|---|
| Build / language | Vite, TypeScript |
| UI | React, React Router |
| State | Zustand (app state), local `useState` for UI-only state |
| Persistence | IndexedDB (profiles, progress, games, settings) |
| Rules | chess.js (single source of truth for game state) |
| Engine | Stockfish WASM, single-threaded lite build, Web Worker with a typed wrapper |
| Board | `chessground` (decided), confirmed on a real tablet at Checkpoint B |
| Styling | Tailwind CSS v4 with semantic tokens (CSS variables), Radix UI primitives |
| i18n | i18next (sv default, en) |
| PWA | vite-plugin-pwa (precache everything, works offline after first visit) |
| Tests | Vitest, Playwright (Chromium plus a WebKit project as a Safari proxy), axe-core |
| Hosting | Static host (GitHub Pages or similar) |
| License | GPL-3.0 (Stockfish and chessground are GPL; see Open Questions) |

Versions are pinned at scaffold time, not now.

## Commands

Planned, not yet verified. They are created in Slice 1.

```
Install:  npm install
Dev:      npm run dev
Build:    npm run build
Preview:  npm run preview
Unit:     npm test
Lint:     npm run lint
Types:    npm run typecheck
E2E:      npm run e2e          # Playwright, Chromium, tablet viewports
A11y:     included in e2e (axe-core on every screen)
Data:     npm run validate:lessons   # every exercise legal and solvable
```

## Project Structure

```
src/
  app/            routing, providers, app shell
  components/     shared UI kit (Button, Card, Dialog, Toast, ProgressPath), colocated tests
  features/
    profiles/     who's-playing screen, avatars
    play/         game screen, levels, saved games
    coach/        hint tiers, coach toggle, message templates
    lessons/      lesson engine, exercise types, progress path
    parent/       parent area, export/import
  engine/         Stockfish worker + typed wrapper, level weakening
  chess/          chess.js helpers (legal-move dots, mate detection, hanging pieces)
  storage/        IndexedDB access, schema, migrations
  i18n/           sv.json, en.json
  content/        lessons as data (FEN + accepted moves), per stage
  assets/         SVG owl, avatars, stickers, piece set, sounds
  styles/         tokens, Tailwind config
e2e/              Playwright tests
scripts/          validate-lessons and other tooling
docs/             research, decisions (ADRs)
```

## Code Style

TypeScript strict. Small focused components (aim under 200 lines), composition over configuration, semantic tokens not raw hex values, every string through i18n. Example of the intended style:

```tsx
export function HintButton({ tier, onAsk }: HintButtonProps) {
  const { t } = useTranslation();
  return (
    <Button variant="secondary" size="lg" onClick={onAsk}>
      <LightbulbIcon aria-hidden />
      {t(`coach.hint.ask.${tier}`)}
    </Button>
  );
}
```

Naming: `PascalCase` components, `camelCase` functions, `kebab-case` files for non-components, i18n keys as dotted paths.

Exercise data example:

```ts
export const matIEttDrag01: Exercise = {
  id: 'stage2-mate1-01',
  fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
  goal: 'mateIn1',
  acceptedMoves: ['a1a8'],
  promptKey: 'lessons.stage2.mate1.prompt01',
};
```

## UX and Accessibility Requirements

- Layout: landscape tablet first (board left as the largest square, a slim owl strip right). Portrait: board on top, panel below. Phones usable down to 360px. Verified at 360, 768, 1024, 1440px.
- Tap targets of at least 48px. Moves by tap or drag.
- Visual direction: the owl identity in `docs/design/`, applied per `docs/decisions/0003-brand-identity.md`. Flat, light-only. Is (page), Midnatt (text and primary), Solros (accent), Baloo 2 headings over Nunito body, one radius scale and one spacing scale, fonts that support å, ä, ö. The board is cream and blue (`#FFF3CF` and `#7C8DD6`). No purple gradients or heavy shadows. (Replaces the earlier cream, green and amber direction.)
- WCAG 2.1 AA. Text contrast of at least 4.5:1. Nothing conveyed by color alone (dots, icons plus text). Labelled buttons, keyboard-reachable controls and `aria-live` move and hint announcements. The board itself is pointer-only (finger or mouse): the keyboard move panel was removed by the user's decision, see `docs/decisions/0003-brand-identity.md`. `prefers-reduced-motion` respected. No flashing and no timers.
- Every screen has loading, error and empty states. Stockfish loads lazily ("Ugglan vaknar…" with a skeleton board). If the engine fails, show a friendly error with retry, and lessons keep working.
- Safari/iPad: single-threaded engine only (no cross-origin isolation needed). IndexedDB can be evicted after about a week of non-use unless the app is on the Home Screen, so the settings screen guides installation and offers file backup.
- Art: open-licensed piece set. The owl, app icons and interface icons are the final artwork in `docs/design/assets/`, used as supplied. Avatars and stickers follow the same flat style.
- Swedish text: drafted by Claude, reviewed by the user, all in one translation file. Informal "du", warm and short.

## Testing Strategy

| Level | Tool | Covers |
|---|---|---|
| Unit | Vitest | Lesson validation, hint tier selection, opponent weakening, mate/hanging-piece detection, progress and unlock rules, storage migrations |
| Data | `validate:lessons` | Every exercise: legal FEN, accepted moves legal, goal actually achieved (for example `mateIn1` really mates) |
| E2E | Playwright (Chromium, tablet landscape and portrait) | Profile selection, play a game, hint tiers, takeback, finish a lesson, resume a saved game, offline |
| A11y | axe-core in Playwright | Every screen |

TDD for logic. Colocate component tests with the component. The Playwright WebKit project runs the same e2e suite as a proxy for iPad Safari (engine worker, service worker, IndexedDB, layout). It is a proxy, not a replacement for a real iPad check. If a WebKit-only failure turns out to be an emulation artifact, it may be skipped with a written reason, never silently.

## Boundaries

- **Always:** run unit tests and lint before committing, keep all UI strings in i18n files, use semantic tokens, add loading/error/empty states for every screen, validate lesson data with the script, keep hints optional and never mark a move "wrong" automatically.
- **Ask first:** adding a dependency, changing the stack, changing the IndexedDB schema (needs a migration), adding anything that sends data off the device, changing the license, adding a backend.
- **Never:** use or mention the user's employer, work registries or work accounts (this is a private family project: install only from the public npm registry, see `.npmrc` and `npm run lint`), commit secrets, add analytics or tracking, add accounts, add competitive elements (ratings, leaderboards, kid-vs-kid comparison), show red "mistake" marking, remove failing tests without approval, push or merge without being asked.

## Build Order (slices)

Slice 1 is delivered as thin vertical increments, each independently verifiable:

1. **1a:** scaffold, app shell, i18n, lint/typecheck/unit/CI, deployed to the static host from a sub-path.
2. **1b:** board with legal-move dots, tap and drag, two-player play on one device.
   **1b+:** owl identity (palette, fonts, logo, owl moods, icons, app icons, social preview), tasks D1 to D9. No new features.
3. **1c:** profiles ("Vem spelar?"), IndexedDB.
4. **1d:** Stockfish worker, 5 levels, lazy load, error and retry state.
5. **1e:** autosave and resume, finished-games list, resign, draw, free takebacks.
6. **1f:** hints (3 tiers) and the Coach toggle.
7. **1g:** PWA and offline, install guides (the settings screen replaces the parent gate, see Slice 4), sounds.

Then:

- **Slice 2:** lesson engine, progress path, Stages 0–2. **Slices 1–2 are the first version the kids use.**
- **Slice 3:** Stages 3–4, stickers (one per finished stage plus a few specials; stars already exist).
- **Slice 4:** Stages 5–6 (Stage 6 as opening-principle lessons; guided whole games come later), settings screen with backup export/import.

## Success Criteria

- **Measurable (automated):** in N simulated games (N to be fixed in the plan, at least 50) between level 1 and a scripted weak opponent (random legal moves, but captures an undefended piece when one is available), level 1 loses or draws at least 40% of games and leaves a piece en prise on at least 30% of its turns. Levels 1–5 are strictly ordered by strength in simulated play. Exact thresholds are tuned in Slice 1d. Settled in 1d: N = 50 games per matchup, a game still going after 100 plies counts as a draw, and a stronger level must score above 50% against the next weaker one (`npm run sim:levels`).
- **Final check (human):** a kid can pick a profile, start a game at level 1 and win it without help, in a playtest with the kids. The app works on an Android tablet (Chrome) and an iPad with no horizontal scroll or tiny targets.
- **Sub-path hosting:** the production build served from a sub-path (for example `/schackugglan/`) loads, registers the service worker, loads the Stockfish worker and WASM, and works offline after the first visit. Checked by an e2e test against `npm run preview` with the real base path.
- A hint always ends in a legal move at tier 3, never marks anything wrong, and never appears unless requested (or Coach is on and a big issue exists).
- Closing and reopening the app resumes the game and the progress for the right profile, offline, after the first visit.
- Every exercise in `content/` passes `validate:lessons`.
- axe-core reports no violations on any screen. Contrast is at least 4.5:1.
- Swedish is the default language. No hard-coded user-facing strings outside i18n files.
- The first-screen JS excludes Stockfish (lazy loaded).

## Open Questions

1. **License:** Stockfish and chessground are GPL-3.0, so GPL-3.0 is the likely license for the repo. **Decided: GPL-3.0.**
2. **Board library:** **Decided: `chessground`** (the lichess.org board; GPL-3.0-or-later, no dependencies, plain DOM behind one React component). The user chose it over `react-chessboard` and skipped the comparison. Claude checks it under Chrome DevTools touch emulation (tap, drag, flip, tap-target size, bundle size), and the user confirms on a real tablet at Checkpoint B.
3. **Piece set:** which open-licensed set (check the license of the chosen set).
4. **Opponent weakening details:** exact Skill Level, depth and mistake-chance per level, tuned by playtesting with the kids.
5. **Swedish terminology:** the research glossary comes from Swedish Wikipedia only. Terms to confirm: "dolk" (skewer), "passerad bonde", "matt i ett drag", "dubbelschack".
6. **Sound assets:** source of move sounds (CC0).
7. **Repo hygiene:** a `main` branch workflow and CI (lint, unit, e2e on push) to be set up in Slice 1a. **Decided: yes**, a lightweight GitHub Actions workflow, deploying to GitHub Pages.
