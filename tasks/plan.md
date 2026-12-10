# Implementation Plan: Schackugglan

Source of truth for requirements: `SPEC.md` (approved 2026-12-01). Task details and checkboxes: `tasks/todo.md`. No external tracker is used.

## Overview

A static, offline-capable Swedish chess coach PWA for two kids. Slice 1 delivers "play a friendly game with optional hints". Slice 2 adds lessons for Stages 0–2. Slices 1–2 are the first version the kids use. Slices 3–4 are planned at phase level only and get broken down at the Slice 2 checkpoint, once real use has taught us something.

## Architecture Decisions

| Decision | Rationale |
|---|---|
| chess.js owns game state; engine and UI only read it | One source of truth for legality, result, FEN. Lessons and play share it. |
| Detectors in `src/chess/` are pure functions over FEN | Hints, Coach and lesson validation all reuse them. Easy to test with fixtures, no engine needed. |
| Stockfish is used only for: opponent moves, tier-3 hint validation, Coach "big thing" check | Keeps hint tiers 1–2 fast, deterministic and explainable in Swedish. |
| Engine behind a typed async interface (`Engine.bestMove(fen, opts)`) | Level weakening, hints and the strength simulation can all use a fake or real engine. |
| Level weakening lives in `engine/levels.ts` as data plus one chooser function | Tuning by playtest means editing numbers, not logic. |
| Exercises are data (FEN + accepted moves + goal) validated by a script | 45–55 lessons of hand-authored content must not rot. Bad data fails CI, not a kid. |
| IndexedDB behind repository functions with versioned migrations | Schema changes are "ask first". Migration tests guard kids' progress. |
| Zustand for app state, repositories for persistence, components never touch IndexedDB directly | Keeps components testable. |
| Vite `base` is configured from one env var; all asset and worker URLs use `import.meta.env.BASE_URL` | GitHub Pages serves from a sub-path. This is a known failure point for workers, WASM and service workers. |
| Rolling-wave planning | Slices 3–4 are not task-level yet. Content-heavy work is better planned after seeing how the kids use the first version. |

## Dependency Graph

```
T1 toolchain
 ├── T2 shell + i18n + UI kit + tokens
 │     ├── T3 CI + Pages deploy (sub-path)
 │     │     └── T4 Playwright + Stockfish smoke on sub-path   ← fail-fast risk spike
 │     ├── T6 Adopt chessground, board component (human confirms on real tablet)
 │     └── T9 Profiles screen ── (T10 Parent gate/area, deferred: now just before T22)
 ├── D1 brand ADR ─┬─ D2 icons + manifest ── D8 social preview + README
 │                 └─ D3 tokens + fonts ── D4 logo ── D5 prototype ── B2 (human picks) ─┬─ D6 owl moods
 │                                                                                      ├─ D7 icons
 │                                                                                      └─ D9 board colours (if yes)
 │                    (D1–D9 sit between Checkpoint B and T8; D6 also feeds T27)
 ├── T5 chess/ legal-move + result helpers ─┬─ T7 Board + game screen (two-player)
 │                                          └─ T17 Detectors ── T18 Hint logic ── T19 Hint UI ── T20 Coach
 ├── T8 storage + migrations ── T9, T15 autosave/finished games
 └── T11 Engine worker ── T12 Levels ── T13 Play vs engine ── T14 Strength simulation
                                                  └── T16 Resign/draw/takebacks
T21 PWA/offline ── needs T4 + most of Slice 1 screens
T22 Sounds + install guides, T23 a11y/responsive pass
Slice 2: T24 schema + validator ── T25 lesson runner ── T26 progress path ── T27 owl ── T28–T31 content
```

## Parallelization

After T2, these are independent and can run in parallel sessions: T5 (chess helpers), T8 (storage), T11 (engine worker), T17 (detectors). Everything else is mostly sequential because it integrates them. Content tasks (T28–T31) can be drafted in parallel with each other once T24 fixes the exercise schema.

## Task Index (details in `tasks/todo.md`)

### Slice 1a: Foundation
- T1 Toolchain scaffold
- T2 App shell, i18n, UI kit, tokens
- T3 CI and Pages deploy from a sub-path
- T4 Playwright and Stockfish smoke test on the sub-path build
- **Checkpoint A:** deployed skeleton loads, engine worker runs from the deployed sub-path

### Slice 1b: Board
- T5 Chess helpers (legal moves, result)
- T6 Adopt chessground: board component, piece set, ADR (confirmed by the human on a real tablet at Checkpoint B)
- T7 Board and two-player game screen
- **Checkpoint B:** two people can play a full legal game on a tablet

### Slice 1b+: Design identity (before T8)
- D1 Brand ADR, glossary and plan amendments
- D2 Icons, manifest and meta tags
- D3 Tokens and fonts
- D4 Logo lockup in the shell
- D5 Prototype: kid-appeal variants (throwaway)
- **Checkpoint B2:** the user, ideally with the kids, picks a variant
- D6 Owl component and moods
- D7 Interface icons
- D8 Social preview, OG image and README
- D9 Board colours (only if the user says yes)
- **Final check:** all five commands green, screenshots, no off-origin request

### Slice 1c: Profiles and storage
- T8 Storage layer and migrations
- T9 "Vem spelar?" profiles
- T9b Profile in the game, edit and delete (hold-gate logic pulled forward from T10)
- (T10 Parent gate and Parent area skeleton: deferred to Slice 1g, see below)
- **Checkpoint C:** two profiles persist across reload

### Slice 1d: Opponent
- T11 Engine worker and typed wrapper
- T12 Level definitions and move chooser
- T13 Play against the engine (UI states)
- T14 Strength simulation
- **Checkpoint D:** measurable level criteria pass, a kid can play a game vs level 1

### Slice 1e: Game lifecycle
- T15 Autosave, resume and finished games
- T16 Resign, draw, new game and free takebacks
- **Checkpoint E:** close and reopen resumes the right profile's game

### Slice 1f: Hints
- T17 Detectors
- T18 Hint tier logic and Swedish templates
- T19 Tips button UI and board highlights
- T20 Coach toggle
- **Checkpoint F:** hints verified on fixtures and by hand

### Slice 1g: Offline and polish
- T21 PWA and offline
- T10 Parent gate and Parent area skeleton (deferred here from Slice 1c on 2026-12-05)
- T22 Sounds and install guides
- T23 Accessibility and responsive pass
- **Checkpoint G (Slice 1 complete):** all Slice 1 success criteria met, playtest with the kids on real tablets

### Slice 2: Lessons (Stages 0–2)
- T24 Exercise schema and `validate:lessons`
- T25 Lesson runner
- T26 Progress path, stars and unlock rules (stage locking removed 2026-12-10, see `SPEC.md`)
- T27 Owl feedback in lessons (the owl itself is D6)
- T28 Content: Stage 0 and placement
- T29 Content: Stage 1 (two batches)
- T30 Content: Stage 2 (two batches)
- **Checkpoint H (first version for the kids):** Slices 1–2 done, plan Slices 3–4 in detail

### Slice 3: Stages 3–4 and stickers (details in `tasks/todo.md`)
- T31 Goals for Stage 3, T32 Goals for Stage 4
- T33 Content: Stage 3, T34 Content: Stage 4
- T35 Sticker storage and rules (schema v3), T36 Sticker artwork, T37 Sticker book and earning moment
- **Checkpoint I**

### Slice 4: Stages 5–6 and the backup
- T38 Goals for Stages 5–6, T39 Content: Stage 5, T40 Content: Stage 6 (opening principles; guided games are later)
- T41 Settings screen (replaces T10, no parent gate), T42 Backup export and import
- **Checkpoint J**

**Parallelization of Slices 3–4 (2026-12-10):** within a slice, T31 and T32 run in parallel, then the four content batches, T35 and T36 run in parallel. Between slices the work is sequential: Slice 4 builds on Slice 3's sticker store (the backup must include stickers) and both edit `types.ts`, `validate-lessons.ts`, `stages.ts`, `sv.json` and `en.json`. One branch and PR per slice, stacked: `open-lessons`, `slice-3`, `slice-4`.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Stockfish WASM worker or service worker fails under the Pages sub-path | High | T3 and T4 test this first, on the deployed build, before any feature work. |
| Stockfish WASM is slow or memory-heavy on the kids' tablets | High | Lite single-threaded build, lazy load, depth cap per level. Test on real devices at Checkpoint D. |
| Level 1 is not weak enough, or is weak in unnatural ways (random-looking blunders) | High | Data-driven levels (T12), strength simulation (T14), playtest tuning. "Human-like" = prefers reasonable moves and sometimes misses captures, not random moves. |
| Hint tiers 1–2 feel unhelpful when no detector fires | Med | Generic fallback question. Review the hint templates with the user. Log nothing; test with fixtures. |
| Board library does not feel good with touch on iPad | Med | Real-tablet check at Checkpoint B (T6 uses emulation only). Wrap the board in one component so it is swappable. |
| iPad evicts IndexedDB after about a week | Med | Install guide (T22) and file backup (Slice 4). Documented, not solvable in code. |
| Swedish copy quality | Med | One translation file, user reviews at each checkpoint. |
| Hand-authored lesson content is the largest effort and could stall | Med | Validator catches data errors early. Content split in batches. Stage 0–2 only for v1. |
| No real tablet available to Claude | Med | DevTools emulation plus user checklists at checkpoints B, D, G. Board library and level tuning stay provisional until confirmed on the kids' devices. |

## Definition of Done (every task)

Tests for the change pass, `npm run lint` and `npm run typecheck` are clean, new user-facing strings are in i18n, new screens have loading, error and empty states, behavior was checked at runtime (not just by tests), and no red "mistake" marking or competitive element was introduced.

## Decisions (confirmed by the user, 2026-12-01)

- License GPL-3.0. Lightweight GitHub Actions CI. Host on GitHub Pages (new to the user, so T3 includes a step-by-step for the one-time repo settings).
- Draw offers vs the engine: accepted only if its evaluation is not clearly better for it (about +100 cp or less) and the game is past move 20.
- Strength simulation: N = 100 games per pairing, thresholds as in the spec, tuned in T14.
- Base path `/schackugglan/`, so the GitHub repo should be named `schackugglan`.

## Device testing without hardware

Claude has no tablet. Verification uses Chrome DevTools emulation (touch, viewport matrix, throttled CPU and network, offline) and Playwright. This covers layout, tap-target size, tap and drag logic and offline behavior. It does **not** cover real touch feel, iOS Safari quirks, real WASM speed on a low-end tablet or IndexedDB eviction. So Checkpoints B, D and G each include a short **real-device checklist for the user**, and the board-library choice (T6) and the level tuning (T14) are provisional until the user has tried them on the kids' tablets.

## Open Questions

1. **GitHub repo:** exists as `git@github.com:jonathananesand/schackugglan.git` (renamed by the user; local `origin` updated). Claude still asks before the first push. Whether it is public is needed for free GitHub Pages: to confirm in T3.
2. **WebKit in Playwright:** decided (the user left the cost/benefit call to Claude): add a WebKit project from T4 onward. Cost is small (one config entry, a bit more CI time) and it is the only Safari signal available without an iPad.
3. **Piece set and sound sources:** to be chosen in T6 and T22 and checked for license.
